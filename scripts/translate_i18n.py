#!/usr/bin/env python3
"""Batch-translate CiteRight UI catalogs with a bilingual-sandwich prompt.

Calls https://api.tokenfactory.nebius.com/v1/chat/completions
model: deepseek-ai/DeepSeek-V4.1-Flash-1017
Reads the API key from disk at runtime. Never prints, logs, or writes the key.
Omits temperature and response_format.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "i18n" / "messages" / "en.json"
OUT_DIR = ROOT / "src" / "i18n" / "messages"
KEY_PATH = Path("/Users/michael/.config/opencode-models/nebius.key")
ENDPOINT = "https://api.tokenfactory.nebius.com/v1/chat/completions"
MODEL = "deepseek-ai/DeepSeek-V4.1-Flash-1017"
PLACEHOLDER_RE = re.compile(r"\{[a-zA-Z0-9_]+\}")
KEEP_TOKENS = ("MLA", "APA", "IEEE", "DOI", "URL", "Chicago", "CiteRight")

LOCALES = {
    "es": {
        "name": "Spanish (Spain)",
        "native": """Eres un redactor nativo de producto académico en español de España. Escribe como si CiteRight hubiera nacido en español: omite pronombres innecesarios y usa el léxico bibliográfico real.
Glosario académico: cita / citas / bibliografía / referencias / obras citadas / artículo de revista / página web / autor / editorial / volumen / número / páginas / fecha de consulta / estilo de citación / trabajo académico.
Botones: Añadir fuente / Copiar / Compartir / Descargar.
Prohibido: potenciar, sin fisuras, siguiente nivel. Confirma terminología en español antes de emitir el JSON.""",
    },
    "es-MX": {
        "name": "Spanish (Mexico)",
        "native": """Eres un redactor nativo de software académico en español de México. Redacta con naturalidad latinoamericana, usando «tú» sin repetir el pronombre.
Glosario académico: cita / citas / bibliografía / referencias / obras citadas / artículo / página web / autor / editorial / volumen / número / páginas / fecha de consulta / estilo de cita / trabajo académico.
Botones: Agregar fuente / Copiar / Compartir / Descargar.
Prohibido: ordenador, vale, potenciar. Confirma terminología en español mexicano antes de emitir el JSON.""",
    },
    "pt-BR": {
        "name": "Portuguese (Brazil)",
        "native": """Você é um redator brasileiro de interfaces acadêmicas. Escreva português do Brasil fluido, tratando por «você».
Glossário acadêmico: citação / citações / bibliografia / referências / obras citadas / artigo científico / página da web / autor / editora / volume / número / páginas / data de acesso / estilo de citação / trabalho acadêmico.
Botões: Adicionar fonte / Copiar / Compartilhar / Baixar.
Proibido: potencializar. Confira os termos em português antes de emitir o JSON.""",
    },
    "fr": {
        "name": "French (France)",
        "native": """Vous êtes un rédacteur UX français spécialisé dans les outils académiques. Infinitif sur les boutons, ponctuation française.
Glossaire académique : citation / citations / bibliographie / références / ouvrages cités / article de revue / page web / auteur / éditeur / volume / numéro / pages / date de consultation / style de citation / travail universitaire.
Boutons : Ajouter une source / Copier / Partager / Télécharger.
Interdit : sans couture. Vérifiez les termes en français avant d'émettre le JSON.""",
    },
    "de": {
        "name": "German",
        "native": """Du bist ein erfahrener deutscher Produkt-Texter für akademische Werkzeuge. Du-Form, kompakte Beschriftungen.
Akademisches Glossar: Zitat / Zitation / Literaturverzeichnis / Quellenangabe / Zeitschriftenartikel / Webseite / Autor / Verlag / Band / Heft / Seiten / Abrufdatum / Zitierstil / wissenschaftliche Arbeit.
Tasten: Quelle hinzufügen / Kopieren / Teilen / Herunterladen.
Verboten: nahtlos. Prüfe Terminologie auf Deutsch, bevor du das JSON ausgibst.""",
    },
    "it": {
        "name": "Italian",
        "native": """Sei un copywriter UX madrelingua italiano per strumenti accademici.
Glossario accademico: citazione / citazioni / bibliografia / riferimenti / opere citate / articolo di rivista / pagina web / autore / editore / volume / fascicolo / pagine / data di consultazione / stile di citazione / elaborato accademico.
Pulsanti: Aggiungi fonte / Copia / Condividi / Scarica.
Vietato: potenziare. Controlla i termini in italiano prima di emettere il JSON.""",
    },
    "nl": {
        "name": "Dutch",
        "native": """Je bent een ervaren Nederlandse productcopywriter voor academische tools. Gebruik je/jij.
Academisch glossarium: citaat / citaten / bibliografie / literatuurlijst / tijdschriftartikel / webpagina / auteur / uitgever / jaargang / nummer / pagina's / raadpleegdatum / citatiestijl / werkstuk.
Knoppen: Bron toevoegen / Kopiëren / Delen / Downloaden.
Verboden: naadloos. Controleer woordkeuze in het Nederlands vóór je de JSON genereert.""",
    },
    "ja": {
        "name": "Japanese",
        "native": """あなたは学術ツール向けの日本語UIコピーライターです。です・ます調、ボタンは体言止め。「あなた」は使いません。
学術用語: 引用 / 参考文献 / 引用文献 / 文献リスト / 学術論文 / 雑誌論文 / ウェブページ / 著者 / 出版社 / 巻 / 号 / ページ / アクセス日 / 引用スタイル
ボタン: 文献を追加 / コピー / 共有 / ダウンロード
禁止: 深掘り、シームレス。出力前に日本語で用語を確認してください。""",
    },
    "ko": {
        "name": "Korean",
        "native": """숙련된 한국어 학술 도구 카피라이터로서 번역투를 배제하고 해요체와 짧은 버튼 레이블을 쓰세요. «당신»은 쓰지 마세요.
학술 용어: 인용 / 참고문헌 / 인용문헌 / 학술 논문 / 학술지 논문 / 웹페이지 / 저자 / 출판사 / 권 / 호 / 쪽 / 접속일 / 인용 양식
버튼: 출처 추가 / 복사 / 공유 / 다운로드
금지: 원활한 경험. 한국어로 용어를 확인한 뒤 JSON을 출력하세요.""",
    },
    "zh-Hans": {
        "name": "Simplified Chinese",
        "native": """你是一位中国大陆学术工具产品文案编辑。请使用简练的简体中文。
学术术语：引用 / 参考文献 / 引文 / 文献列表 / 学术论文 / 期刊文章 / 网页 / 作者 / 出版社 / 卷 / 期 / 页码 / 访问日期 / 引用格式
按钮：添加文献 / 复制 / 分享 / 下载
禁用：赋能、无缝。请先用简体中文确认术语，再输出 JSON。""",
    },
    "zh-Hant": {
        "name": "Traditional Chinese (Taiwan)",
        "native": """你是一位熟悉台灣用語的繁體中文產品文案編輯。一律採用台灣慣用詞彙，嚴禁簡體轉碼或大陸用語。
學術術語必須使用：引文 / 參考文獻 / 學術論文。並用：引用格式、期刊文章、網頁、作者、出版社、卷、期、頁碼、擷取日期。
禁用：软件、数据、视频、设置、链接（應作連結）、提取（應作擷取）、参考文献（應作參考文獻）、学术论文（應作學術論文）。
請先以繁體中文確認術語，再輸出 JSON。""",
    },
    "ru": {
        "name": "Russian",
        "native": """Вы — опытный русскоязычный UX-редактор академических инструментов. Соблюдайте склонение числительных.
Академический глоссарий: цитата / цитирование / список литературы / библиография / журнальная статья / веб-страница / автор / издательство / том / выпуск / страницы / дата обращения / стиль цитирования / научная работа.
Кнопки: Добавить источник / Копировать / Поделиться / Скачать.
Запрещено: бесшовный. Проверьте термины по-русски перед выдачей JSON.""",
    },
    "uk": {
        "name": "Ukrainian",
        "native": """Ви — досвідчений український UX-редактор академічних інструментів. Пишіть чистою українською без русизмів.
Академічний глосарій: цитата / цитування / список літератури / бібліографія / журнальна стаття / вебсторінка / автор / видавництво / том / випуск / сторінки / дата звернення / стиль цитування / наукова робота.
Кнопки: Додати джерело / Копіювати / Поділитися / Завантажити.
Заборонено: настройки. Перевірте терміни українською перед видачею JSON.""",
    },
    "pl": {
        "name": "Polish",
        "native": """Jesteś doświadczonym polskim copywriterem UX narzędzi akademickich. Dbaj o odmianę liczebników.
Słownik akademicki: cytat / cytowanie / bibliografia / literatura cytowana / artykuł z czasopisma / strona internetowa / autor / wydawnictwo / tom / numer / strony / data dostępu / styl cytowania / praca naukowa.
Przyciski: Dodaj źródło / Kopiuj / Udostępnij / Pobierz.
Zakazane: bezproblemowe. Sprawdź terminy po polsku przed wygenerowaniem JSON.""",
    },
    "tr": {
        "name": "Turkish",
        "native": """Ana dili Türkçe olan bir akademik araç UX yazarısınız. İ/ı dönüşümüne dikkat edin.
Akademik sözlük: alıntı / atıf / kaynakça / bibliyografya / dergi makalesi / web sayfası / yazar / yayınevi / cilt / sayı / sayfalar / erişim tarihi / atıf stili / akademik çalışma.
Düğmeler: Kaynak ekle / Kopyala / Paylaş / İndir.
Yasak: kusursuz deneyim. JSON vermeden önce terimleri Türkçe kontrol edin.""",
    },
    "ar": {
        "name": "Arabic",
        "native": """أنت كاتب واجهات خبير بالعربية الفصحى العصرية لأدوات أكاديمية. التزم بالجمع وعزل الرموز اللاتينية بعلامات ⁦...⁩.
المسرد الأكاديمي: اقتباس / توثيق / قائمة المراجع / ببليوغرافيا / مقالة دورية / صفحة ويب / مؤلف / ناشر / مجلد / عدد / صفحات / تاريخ الاطلاع / نمط التوثيق / بحث أكاديمي
الأزرار: إضافة مصدر / نسخ / مشاركة / تنزيل
حافظ على MLA وAPA وIEEE وDOI وURL كما هي. راجع المصطلحات بالعربية قبل إصدار JSON.""",
    },
    "he": {
        "name": "Hebrew",
        "native": """את/ה קופירייטר/ית מוצר לעברית מודרנית של כלי ציטוט אקדמי. העדף/י שמות פעולה בכפתורים ובודד/י טקסט לועזי בתווי ⁦...⁩.
מונחים אקדמיים: ציטוט / מראה מקום / רשימת מקורות / ביבליוגרפיה / מאמר בכתב עת / דף אינטרנט / מחבר / הוצאה / כרך / גיליון / עמודים / תאריך גישה / סגנון ציטוט / עבודה אקדמית
כפתורים: הוספת מקור / העתקה / שיתוף / הורדה
השאר/י MLA ו-APA ו-IEEE ו-DOI ו-URL. בחר/י מונחים בעברית לפני הפקת JSON.""",
    },
    "hi": {
        "name": "Hindi",
        "native": """आप हिंदी शैक्षणिक टूल UX कॉपीराइटर हैं। शब्दशः अनुवाद न करें; अंक 0-9 रखें।
शैक्षणिक शब्दावली: उद्धरण / संदर्भ सूची / ग्रंथ सूची / शोध पत्र / जर्नल लेख / वेब पेज / लेखक / प्रकाशक / खंड / अंक / पृष्ठ / पहुँच तिथि / उद्धरण शैली
बटन: स्रोत जोड़ें / कॉपी / साझा करें / डाउनलोड
JSON से पहले हिंदी में शब्दावली जाँचें।""",
    },
    "id": {
        "name": "Indonesian",
        "native": """Anda adalah copywriter produk akademik berbahasa Indonesia. Tulis bahasa yang lugas dengan sapaan Anda.
Glosarium akademik: kutipan / sitasi / daftar pustaka / bibliografi / artikel jurnal / halaman web / penulis / penerbit / volume / nomor / halaman / tanggal akses / gaya sitasi / karya ilmiah.
Tombol: Tambah sumber / Salin / Bagikan / Unduh.
Periksa istilah dalam bahasa Indonesia sebelum mengeluarkan JSON.""",
    },
    "vi": {
        "name": "Vietnamese",
        "native": """Bạn là chuyên gia viết nội dung UX tiếng Việt cho công cụ học thuật. Hãy viết tự nhiên, tránh văn dịch máy.
Thuật ngữ học thuật: trích dẫn / tài liệu tham khảo / thư mục / bài báo khoa học / bài tạp chí / trang web / tác giả / nhà xuất bản / tập / số / trang / ngày truy cập / kiểu trích dẫn.
Nút: Thêm nguồn / Sao chép / Chia sẻ / Tải xuống.
Xác nhận thuật ngữ bằng tiếng Việt trước khi xuất JSON.""",
    },
    "th": {
        "name": "Thai",
        "native": """คุณคือนักเขียน UX ภาษาไทยสำหรับเครื่องมือวิชาการ เขียนภาษาไทยที่เป็นธรรมชาติ ไม่แปลตรงตัว
ศัพท์วิชาการ: การอ้างอิง / รายการอ้างอิง / บรรณานุกรม / บทความวิชาการ / บทความวารสาร / หน้าเว็บ / ผู้แต่ง / สำนักพิมพ์ / ปีที่ / ฉบับที่ / หน้า / วันที่เข้าถึง / รูปแบบการอ้างอิง
ปุ่ม: เพิ่มแหล่งที่มา / คัดลอก / แชร์ / ดาวน์โหลด
ตรวจศัพท์ภาษาไทยก่อนส่ง JSON""",
    },
    "my": {
        "name": "Burmese",
        "native": """သင်သည် ပညာရပ်ဆိုင်ရာ ကိုးကားချက်ကိရိယာအတွက် မြန်မာ UI စာတည်းဖြစ်သည်။ သဘာဝကျပြီး ယဉ်ကျေးသော မြန်မာစကားပြေ («ပါ») ဖြင့် ရေးပါ။ placeholder နှင့် ဂဏန်း 0-9 ကို ထိန်းပါ။
ပညာရပ်ဝေါဟာရ - ကိုးကားချက် / ကိုးကားစာရင်း / ကျမ်းကိုးစာရင်း / ပညာရပ်စာတမ်း / ဂျာနယ်ဆောင်းပါး / ဝဘ်စာမျက်နှာ / စာရေးသူ / ထုတ်ဝေသူ / ကိုးကားပုံစံ
ခလုတ်များ - ရင်းမြစ်ထည့်ရန် / ကူးယူရန် / မျှဝေရန် / ဒေါင်းလုဒ်
JSON မထုတ်မီ မြန်မာဘာသာဖြင့် စိစစ်ပါ။""",
    },
}


def placeholders(value: str) -> list[str]:
    return sorted(PLACEHOLDER_RE.findall(value))


def extract_json(text: str) -> dict:
    raw = text.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    start = raw.find("{")
    end = raw.rfind("}")
    if start < 0 or end < 0:
        raise ValueError("no JSON object in model output")
    return json.loads(raw[start : end + 1])


def translate_locale(code: str, source: dict[str, str], api_key: str) -> tuple[str, dict[str, str]]:
    spec = LOCALES[code]
    system = (
        "You translate academic citation-tool UI strings. Return one JSON object only, "
        "with the same keys as the source. Keep placeholders such as {count}, {n}, {own}, "
        "{heading}, {kind} unchanged. Keep MLA, APA, Chicago, IEEE, DOI, URL, CiteRight, "
        "Purdue OWL, MIT, and official citation syntax tokens unchanged. Do not add keys. "
        "Do not wrap the JSON in markdown. Citation style names stay MLA / APA / Chicago / IEEE."
    )
    user = (
        "Layer A — structural contract:\n"
        "- Output a JSON object whose keys exactly match the source keys.\n"
        "- Preserve every {placeholder} exactly, including spelling and braces.\n"
        "- Keep MLA, APA, Chicago, IEEE, DOI, URL, CiteRight, Purdue OWL, MIT.\n"
        "- Keep official citation output labels recognizable; do not invent a new citation syntax.\n"
        "- For Arabic and Hebrew, wrap Latin tokens, URLs, DOI strings, and style names with Unicode isolates ⁦ and ⁩.\n"
        "- Use Western digits 0-9.\n"
        "- Taiwan zh-Hant must use 引文 / 參考文獻 / 學術論文 and Taiwan vocabulary.\n\n"
        f"Layer B — native-language preload for {spec['name']}:\n"
        f"{spec['native']}\n\n"
        "Source English JSON:\n"
        f"{json.dumps(source, ensure_ascii=False, indent=2)}\n"
    )
    body = json.dumps(
        {
            "model": MODEL,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    last_error = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            content = payload["choices"][0]["message"]["content"]
            translated = extract_json(content)
            missing = [k for k in source if k not in translated or not str(translated[k]).strip()]
            extra = [k for k in translated if k not in source]
            if missing or extra:
                raise ValueError(f"{code}: key mismatch missing={missing} extra={extra}")
            out: dict[str, str] = {}
            for key, src_val in source.items():
                dst_val = str(translated[key]).strip()
                if placeholders(src_val) != placeholders(dst_val):
                    raise ValueError(f"{code}.{key}: placeholder mismatch")
                for token in KEEP_TOKENS:
                    if token in src_val and token not in dst_val:
                        raise ValueError(f"{code}.{key}: missing token {token}")
                out[key] = dst_val
            return code, out
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError, json.JSONDecodeError) as exc:
            last_error = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"{code} failed: {last_error}")


def main() -> int:
    source = json.loads(SRC.read_text(encoding="utf-8"))
    api_key = KEY_PATH.read_text(encoding="utf-8").strip()
    wanted = sys.argv[1:] or list(LOCALES)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    failures: list[str] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(translate_locale, code, source, api_key): code for code in wanted}
        for fut in as_completed(futures):
            code = futures[fut]
            try:
                locale, data = fut.result()
                path = OUT_DIR / f"{locale}.json"
                path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                print(f"wrote {path.relative_to(ROOT)} ({len(data)} keys)", flush=True)
            except Exception as exc:  # noqa: BLE001
                failures.append(f"{code}: {exc}")
                print(f"FAIL {code}: {exc}", flush=True)
    if failures:
        print("FAILED locales:", "; ".join(failures), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

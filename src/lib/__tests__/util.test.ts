import { describe, expect, it } from "vitest";
import {
  clean,
  effectiveYear,
  ensurePeriod,
  formatDateAPA,
  formatDateChicago,
  formatDateMLA,
  has,
  initials,
  isCitable,
  joinParts,
  normalizeDoi,
  parseISODate,
  pageRangeEnDash,
  sentenceCase,
  titleCase,
  urlLooksLikeDoi,
  validateSource,
} from "../util";
import type { Source } from "../types";

const base = (over: Partial<Source> = {}): Source => ({
  id: "x",
  type: "book",
  title: "A Title",
  authors: [],
  ...over,
});

describe("string helpers", () => {
  it("has() rejects empty/whitespace", () => {
    expect(has("a")).toBe(true);
    expect(has("  ")).toBe(false);
    expect(has(undefined)).toBe(false);
    expect(has(null)).toBe(false);
  });

  it("clean() collapses whitespace", () => {
    expect(clean("  a   b\tc  ")).toBe("a b c");
  });

  it("joinParts() drops empties and cleans", () => {
    expect(joinParts(["a", undefined, "  b ", ""], ", ")).toBe("a, b");
  });

  it("ensurePeriod() adds a period only when needed", () => {
    expect(ensurePeriod("Smith")).toBe("Smith.");
    expect(ensurePeriod("Smith.")).toBe("Smith.");
    expect(ensurePeriod("Really?")).toBe("Really?");
    expect(ensurePeriod("Wow!")).toBe("Wow!");
    expect(ensurePeriod("")).toBe("");
  });
});

describe("titleCase", () => {
  it("capitalizes major words and lowercases interior small words", () => {
    expect(titleCase("the lord of the rings")).toBe("The Lord of the Rings");
  });
  it("always capitalizes the last word", () => {
    expect(titleCase("a song to sing for")).toBe("A Song to Sing For");
  });
  it("capitalizes the first word after a colon", () => {
    expect(titleCase("hamlet: a tragedy")).toBe("Hamlet: A Tragedy");
  });
  it("preserves intentional internal capitals", () => {
    expect(titleCase("the iPhone era")).toBe("The iPhone Era");
  });
  it("capitalizes the first letter of non-ASCII titles", () => {
    expect(titleCase("école des femmes")).toBe("École Des Femmes");
    expect(titleCase("über die grundlagen")).toBe("Über Die Grundlagen");
    expect(titleCase("война и мир")).toBe("Война И Мир");
  });
  it("does not capitalize a letter that follows a digit", () => {
    expect(titleCase("the 19th century")).toBe("The 19th Century");
    expect(titleCase("music of the 1960s")).toBe("Music of the 1960s");
    expect(titleCase("journal of 20th century history")).toBe(
      "Journal of 20th Century History",
    );
    expect(titleCase("3D Printing in Medicine")).toBe("3D Printing in Medicine");
    expect(titleCase("the 5G revolution")).toBe("The 5G Revolution");
  });
  it("lowercases longer prepositions in the middle of a title", () => {
    expect(titleCase("Race Relations since the Civil War")).toBe(
      "Race Relations since the Civil War",
    );
    expect(titleCase("Life throughout History")).toBe("Life throughout History");
  });
  it("keeps name particles and ordinary words that are not prepositions", () => {
    expect(titleCase("The Da Vinci Code")).toBe("The Da Vinci Code");
    expect(titleCase("The Ten Commandments")).toBe("The Ten Commandments");
    expect(titleCase("The Last Ten Years")).toBe("The Last Ten Years");
    expect(titleCase("La La Land")).toBe("La La Land");
    expect(titleCase("Some Like It Hot")).toBe("Some Like It Hot");
    expect(titleCase("Black Hawk Down: A Story of Modern War")).toBe(
      "Black Hawk Down: A Story of Modern War",
    );
    expect(titleCase("Turn Down the Heat")).toBe("Turn Down the Heat");
    expect(titleCase("The Bin Laden Papers")).toBe("The Bin Laden Papers");
  });
  it("does not capitalize the word after an abbreviation period", () => {
    expect(titleCase("The U.S. and China")).toBe("The U.S. and China");
    expect(titleCase("The U.S. in Decline")).toBe("The U.S. in Decline");
    expect(titleCase("Washington, D.C. and the World")).toBe(
      "Washington, D.C. and the World",
    );
    expect(titleCase("Dr. and Mrs. Smith")).toBe("Dr. and Mrs. Smith");
  });
  it("leaves two-digit decades and multipliers as typed", () => {
    expect(titleCase("Music of the 60s")).toBe("Music of the 60s");
    expect(titleCase("Life in Your 20s and 30s")).toBe("Life in Your 20s and 30s");
    expect(titleCase("The 10x Rule")).toBe("The 10x Rule");
  });
  it("keeps a designation A", () => {
    expect(titleCase("Vitamin A Deficiency in Children")).toBe(
      "Vitamin A Deficiency in Children",
    );
    expect(titleCase("Vitamin A: A Review")).toBe("Vitamin A: A Review");
    expect(titleCase("Hepatitis A, B, and C")).toBe("Hepatitis A, B, and C");
    expect(titleCase("Vitamins (Vitamin A) in Diet")).toBe(
      "Vitamins (Vitamin A) in Diet",
    );
    expect(titleCase("“Vitamin A” in Practice")).toBe("“Vitamin A” in Practice");
    expect(titleCase("Is It Vitamin A? A Trial")).toBe("Is It Vitamin A? A Trial");
  });
  it("keeps a typed lowercase name particle", () => {
    expect(titleCase("Leonardo da Vinci")).toBe("Leonardo da Vinci");
    expect(titleCase("The Letters of Vincent van Gogh")).toBe(
      "The Letters of Vincent van Gogh",
    );
    expect(titleCase("Charles de Gaulle and France")).toBe(
      "Charles de Gaulle and France",
    );
    expect(titleCase("The Rise of Mohammed bin Salman")).toBe(
      "The Rise of Mohammed bin Salman",
    );
  });
  it("capitalizes the last word before a colon or comma", () => {
    expect(titleCase("What We Live For: A Memoir")).toBe(
      "What We Live For: A Memoir",
    );
    expect(titleCase("The World We Live In: A History")).toBe(
      "The World We Live In: A History",
    );
    expect(titleCase("Carry On, Jeeves")).toBe("Carry On, Jeeves");
  });
  it("keeps legal v. lowercase", () => {
    expect(titleCase("Roe v. Wade")).toBe("Roe v. Wade");
    expect(titleCase("Roe V. Wade")).toBe("Roe V. Wade");
    expect(titleCase("Eugene V. Debs: Citizen and Socialist")).toBe(
      "Eugene V. Debs: Citizen and Socialist",
    );
    expect(titleCase("V. S. Naipaul: A Materialist Reading")).toBe(
      "V. S. Naipaul: A Materialist Reading",
    );
    expect(titleCase("V. I. Lenin and the Party")).toBe("V. I. Lenin and the Party");
    expect(titleCase("Henry V.")).toBe("Henry V.");
  });
  it("converts short headline titles whose later words are small words", () => {
    expect(sentenceCase("Growing Up")).toBe("Growing up");
    expect(sentenceCase("Moving On")).toBe("Moving on");
    expect(sentenceCase("Breaking Through")).toBe("Breaking through");
    expect(sentenceCase("Settling Down")).toBe("Settling down");
    expect(sentenceCase("Before and After")).toBe("Before and after");
    expect(sentenceCase("Growing Up in the 60s")).toBe("Growing up in the 60s");
  });
  it("keeps medical acronyms that resemble honorifics", () => {
    expect(sentenceCase("Diffusion-weighted MR imaging of the brain")).toBe(
      "Diffusion-weighted MR imaging of the brain",
    );
    expect(sentenceCase("Early repolarization and ST elevation in athletes")).toBe(
      "Early repolarization and ST elevation in athletes",
    );
    expect(sentenceCase("Cognitive decline in MS patients")).toBe(
      "Cognitive decline in MS patients",
    );
    expect(sentenceCase("Ebola in DR congo")).toBe("Ebola in DR congo");
    expect(sentenceCase("Ebola in DR Congo")).toBe("Ebola in DR congo");
    expect(sentenceCase("MR imaging of the knee")).toBe("MR imaging of the knee");
  });
  it("keeps a typed surname after an initial", () => {
    expect(sentenceCase("V. S. Naipaul: A Materialist Reading")).toBe(
      "V. S. Naipaul: A materialist reading",
    );
    expect(sentenceCase("V. I. Lenin and the Party")).toBe(
      "V. I. Lenin and the party",
    );
    expect(sentenceCase("J. R. R. Tolkien: Author of the Century")).toBe(
      "J. R. R. Tolkien: Author of the century",
    );
    expect(sentenceCase("C. S. Lewis and the Church")).toBe(
      "C. S. Lewis and the church",
    );
    expect(sentenceCase("T. S. Eliot and Modernism")).toBe(
      "T. S. Eliot and modernism",
    );
    expect(sentenceCase("John F. Kennedy and the Cold War")).toBe(
      "John F. Kennedy and the cold war",
    );
    expect(sentenceCase("E. coli infections")).toBe("E. coli infections");
    expect(sentenceCase("Part 1. The Beginning")).toBe("Part 1. The beginning");
    expect(sentenceCase("The Novels of J.R.R. Tolkien")).toBe(
      "The novels of J.R.R. Tolkien",
    );
    expect(sentenceCase("The Poetry of T.S. Eliot")).toBe(
      "The poetry of T.S. Eliot",
    );
    expect(sentenceCase("The Letters of D.H. Lawrence")).toBe(
      "The letters of D.H. Lawrence",
    );
    expect(sentenceCase("Understanding J.D. Salinger")).toBe(
      "Understanding J.D. Salinger",
    );
    expect(sentenceCase("C.S. Lewis and the Church")).toBe(
      "C.S. Lewis and the church",
    );
    expect(sentenceCase("The U.S. Economy in Crisis")).toBe(
      "The U.S. economy in crisis",
    );
    expect(sentenceCase("Collected Works of A.M. Turing")).toBe(
      "Collected works of A.M. Turing",
    );
    expect(sentenceCase("The Life of M.A. Jinnah")).toBe(
      "The life of M.A. Jinnah",
    );
    expect(sentenceCase("The Legacy of M.S. Swaminathan")).toBe(
      "The legacy of M.S. Swaminathan",
    );
  });
  it("converts headline titles whose hyphenated words have a lowercase second part", () => {
    expect(sentenceCase("Meta-analysis of Randomized Trials")).toBe(
      "Meta-analysis of randomized trials",
    );
    expect(sentenceCase("X-ray Imaging of Bone")).toBe("X-ray imaging of bone");
    expect(sentenceCase("Evidence-based Medicine in Practice")).toBe(
      "Evidence-based medicine in practice",
    );
    expect(sentenceCase("Self-esteem and Academic Achievement")).toBe(
      "Self-esteem and academic achievement",
    );
    expect(sentenceCase("The Rise of E-commerce in China")).toBe(
      "The rise of E-commerce in china",
    );
    expect(sentenceCase("Effects of omega-3 Fatty Acids on Heart Disease")).toBe(
      "Effects of omega-3 fatty acids on heart disease",
    );
    expect(sentenceCase("The Role of beta-Carotene in Vision")).toBe(
      "The role of beta-carotene in vision",
    );
    expect(sentenceCase("The Effects of face-to-face Teaching")).toBe(
      "The effects of face-to-face teaching",
    );
    expect(sentenceCase("Inside al-Qaeda: Global Network of Terror")).toBe(
      "Inside al-Qaeda: Global network of terror",
    );
    expect(sentenceCase("Civil Society in post-Soviet Russia")).toBe(
      "Civil society in post-Soviet russia",
    );
    expect(sentenceCase("Obesity among non-Hispanic Black Women")).toBe(
      "Obesity among non-Hispanic black women",
    );
    expect(sentenceCase("The Rise of e-Commerce in China")).toBe(
      "The rise of e-commerce in china",
    );
    expect(sentenceCase("Attention-Deficit/Hyperactivity Disorder in Adults")).toBe(
      "Attention-deficit/hyperactivity disorder in adults",
    );
  });
  it("keeps a leading Greek symbol and capitalizes the next Latin letter", () => {
    expect(titleCase("β-catenin signaling in cancer")).toBe(
      "β-Catenin Signaling in Cancer",
    );
    expect(sentenceCase("β-catenin signaling in cancer")).toBe(
      "β-Catenin signaling in cancer",
    );
    expect(sentenceCase("α-Synuclein in Lewy bodies")).toBe(
      "α-Synuclein in Lewy bodies",
    );
    expect(titleCase("μ-opioid receptors")).toBe("μ-Opioid Receptors");
    expect(titleCase("Οδύσσεια")).toBe("Οδύσσεια");
    expect(sentenceCase("µ-opioid receptors in the brain")).toBe(
      "µ-Opioid receptors in the brain",
    );
    expect(titleCase("The µ-opioid Receptor in Pain")).toBe(
      "The µ-Opioid Receptor in Pain",
    );
    expect(titleCase("γδ T Cells: An Important Source of IL-17")).toBe(
      "γδ T Cells: An Important Source of IL-17",
    );
    expect(sentenceCase("αβ T cells and disease")).toBe(
      "αβ T cells and disease",
    );
  });
  it("keeps mid-title slashed names and converts ordinary slash compounds", () => {
    expect(sentenceCase("The Israeli/Palestinian Conflict")).toBe(
      "The Israeli/Palestinian conflict",
    );
    expect(sentenceCase("The Kennedy/Nixon Debates")).toBe(
      "The Kennedy/Nixon debates",
    );
    expect(sentenceCase("The Mason/Dixon Line")).toBe(
      "The Mason/Dixon line",
    );
    expect(sentenceCase("Input/Output Analysis")).toBe(
      "Input/output analysis",
    );
  });
  it("converts headline titles that contain one lowercase species name", () => {
    expect(sentenceCase("Pseudomonas aeruginosa Biofilms")).toBe(
      "Pseudomonas aeruginosa biofilms",
    );
    expect(sentenceCase("Homo sapiens and the Future")).toBe(
      "Homo sapiens and the future",
    );
    expect(sentenceCase("Plasmodium falciparum Malaria in Kenya")).toBe(
      "Plasmodium falciparum malaria in kenya",
    );
    expect(sentenceCase("The great Gatsby")).toBe("The great Gatsby");
    expect(sentenceCase("The Cambridge companion to Shakespeare")).toBe(
      "The Cambridge companion to Shakespeare",
    );
    expect(sentenceCase("Helicobacter pylori Infection and the Development of Gastric Cancer")).toBe(
      "Helicobacter pylori infection and the development of gastric cancer",
    );
    expect(sentenceCase("Toxoplasma gondii Infection in Humans")).toBe(
      "Toxoplasma gondii infection in humans",
    );
    expect(sentenceCase("Trypanosoma cruzi and Chagas Disease")).toBe(
      "Trypanosoma cruzi and chagas disease",
    );
    expect(sentenceCase("Pseudomonas aeruginosa and Candida albicans Biofilms")).toBe(
      "Pseudomonas aeruginosa and candida albicans biofilms",
    );
    expect(sentenceCase("Expansion of Hematopoietic Stem Cells ex vivo")).toBe(
      "Expansion of hematopoietic stem cells ex vivo",
    );
    expect(sentenceCase("A Priori Knowledge")).toBe("A priori knowledge");
    expect(sentenceCase("Post hoc Analysis")).toBe("Post hoc analysis");
    expect(sentenceCase("Either/Or")).toBe("Either/or");
    expect(sentenceCase("Breaking Bad [TV series]")).toBe(
      "Breaking bad [TV series]",
    );
    expect(sentenceCase("Campbell Biology, tenth edition")).toBe(
      "Campbell biology, tenth edition",
    );
  });
  it("keeps names in sentence-case titles that already contain a lowercase word", () => {
    expect(sentenceCase("Napoleon's invasion of Russia")).toBe(
      "Napoleon's invasion of Russia",
    );
    expect(sentenceCase("The Norman conquest of England")).toBe(
      "The Norman conquest of England",
    );
    expect(sentenceCase("The Nazi occupation of Paris")).toBe(
      "The Nazi occupation of Paris",
    );
    expect(sentenceCase("Jane Austen's letters")).toBe("Jane Austen's letters");
    expect(sentenceCase("Climate policy in Germany")).toBe(
      "Climate policy in Germany",
    );
    expect(sentenceCase("Word learning as Bayesian inference.")).toBe(
      "Word learning as Bayesian inference.",
    );
    expect(sentenceCase("Optimal timing and the Weber function.")).toBe(
      "Optimal timing and the Weber function.",
    );
    expect(sentenceCase("Murein segregation in Escherichia coli")).toBe(
      "Murein segregation in Escherichia coli",
    );
    expect(sentenceCase("Gun violence in the United States")).toBe(
      "Gun violence in the United States",
    );
    expect(sentenceCase("Student debt in the United States")).toBe(
      "Student debt in the United States",
    );
    expect(sentenceCase("Climate change and the Great Barrier Reef")).toBe(
      "Climate change and the Great Barrier Reef",
    );
    expect(
      sentenceCase("Publication manual of the American Psychological Association"),
    ).toBe("Publication manual of the American Psychological Association");
    expect(
      sentenceCase("Geology of the Calico Peak quadrangle, Kane County, Utah"),
    ).toBe("Geology of the Calico Peak quadrangle, Kane County, Utah");
  });
  it("keeps letter-and-number tokens such as A2 in title case", () => {
    expect(titleCase("Annexin A2 in Cancer Progression")).toBe(
      "Annexin A2 in Cancer Progression",
    );
    expect(titleCase("Apolipoprotein A1")).toBe("Apolipoprotein A1");
    expect(titleCase("A431 Cells")).toBe("A431 Cells");
    expect(titleCase("Phospholipase A2")).toBe("Phospholipase A2");
    expect(titleCase("The A3 Method")).toBe("The A3 Method");
    expect(sentenceCase("Annexin A2 in Cancer Progression")).toBe(
      "Annexin A2 in cancer progression",
    );
  });
  it("converts headline titles that contain one uncommon lowercase word", () => {
    expect(sentenceCase("Dates and Times Made Easy with lubridate")).toBe(
      "Dates and times made easy with lubridate",
    );
    expect(
      sentenceCase("Building Predictive Models in R Using the caret Package"),
    ).toBe("Building predictive models in R using the caret package");
    expect(sentenceCase("Reshaping Data with the reshape Package")).toBe(
      "Reshaping data with the reshape package",
    );
    expect(
      sentenceCase(
        "A Randomized, Controlled Trial of 3.0 mg of Liraglutide in Weight Management",
      ),
    ).toBe(
      "A randomized, controlled trial of 3.0 mg of liraglutide in weight management",
    );
    expect(sentenceCase("Principles of Modern Radar: Basic principles")).toBe(
      "Principles of modern radar: Basic principles",
    );
    expect(
      sentenceCase("Schemes for ab initio Total-Energy Calculations"),
    ).toBe("Schemes for ab initio Total-Energy calculations");
    expect(sentenceCase("Determinants of per capita Income Growth")).toBe(
      "Determinants of per capita income growth",
    );
    expect(sentenceCase("The Selfish Gene, 30th anniversary edition")).toBe(
      "The selfish gene, 30th anniversary edition",
    );
    expect(sentenceCase("The U.S. Navy: A Concise History")).toBe(
      "The U.S. Navy: A concise history",
    );
    expect(sentenceCase("The U.S. Constitution")).toBe("The U.S. Constitution");
    expect(sentenceCase("The U.S. Congress")).toBe("The U.S. Congress");
    expect(sentenceCase("The U.S. Economy in Crisis")).toBe(
      "The U.S. economy in crisis",
    );
    expect(
      sentenceCase("The Social Life of Materials : Studies in materials and society"),
    ).toBe("The social life of materials : Studies in materials and society");
    expect(
      sentenceCase(
        "Publisher Correction: Thermo-optically induced transparency on a photonic chip",
      ),
    ).toBe(
      "Publisher correction: Thermo-optically induced transparency on a photonic chip",
    );
    expect(sentenceCase("Schistosoma mansoni Infection")).toBe(
      "Schistosoma mansoni infection",
    );
    expect(sentenceCase("The lac Operon")).toBe("The lac operon");
    expect(sentenceCase("Short Introduction to pytest")).toBe(
      "Short introduction to pytest",
    );
    expect(sentenceCase("Data Wrangling with dplyr")).toBe(
      "Data wrangling with dplyr",
    );
    expect(sentenceCase("Edexcel A-Level Mathematics")).toBe(
      "Edexcel A-Level mathematics",
    );
    expect(sentenceCase("A People's History of the Supreme Court")).toBe(
      "A people's history of the supreme court",
    );
    expect(sentenceCase("A people's history of the Supreme Court")).toBe(
      "A people's history of the Supreme Court",
    );
    expect(sentenceCase("The Role of the Federal Government in Education")).toBe(
      "The role of the federal government in education",
    );
    expect(sentenceCase("Women in the Air Force")).toBe("Women in the air force");
    expect(sentenceCase("The Forest Service and the Greatest Good")).toBe(
      "The forest service and the greatest good",
    );
    expect(sentenceCase("The U.S. Supreme Court")).toBe("The U.S. Supreme Court");
    expect(sentenceCase("Fitting Linear Mixed-Effects Models Using lme4")).toBe(
      "Fitting linear mixed-effects models using lme4",
    );
    expect(
      sentenceCase("Python for Data Analysis: Data Wrangling with pandas, NumPy, and Jupyter"),
    ).toBe("Python for data analysis: Data wrangling with pandas, NumPy, and jupyter");
    expect(
      sentenceCase("Interactive Web-Based Data Visualization with R, plotly, and shiny"),
    ).toBe("Interactive web-based data visualization with R, plotly, and shiny");
    expect(sentenceCase("Constituents of Leonotis leonurus Flowering Tops")).toBe(
      "Constituents of leonotis leonurus flowering tops",
    );
    expect(sentenceCase("Mus musculus Genetics")).toBe("Mus musculus genetics");
    expect(sentenceCase("Ginkgo biloba Extract")).toBe("Ginkgo biloba extract");
    expect(
      sentenceCase("Applications in higher education – where are the educators?"),
    ).toBe("Applications in higher education – Where are the educators?");
    expect(sentenceCase("Cytochrome P450 — physiological key factor")).toBe(
      "Cytochrome P450 — Physiological key factor",
    );
    expect(sentenceCase("How to read Lacan")).toBe("How to read Lacan");
    expect(sentenceCase("Living with dementia in Japan")).toBe(
      "Living with dementia in Japan",
    );
    expect(sentenceCase("From Plato to postmodernism")).toBe(
      "From Plato to postmodernism",
    );
    expect(sentenceCase("Pairing Mechanism in Fe-Based Superconductors")).toBe(
      "Pairing mechanism in Fe-based superconductors",
    );
    expect(sentenceCase("Segregation-Assisted Plasticity in Ni-Based Superalloys")).toBe(
      "Segregation-assisted plasticity in Ni-based superalloys",
    );
    expect(sentenceCase("Allosteric Model of Ca-Dependent Exocytosis")).toBe(
      "Allosteric model of Ca-dependent exocytosis",
    );
    expect(sentenceCase("Staging of Alzheimer-Related Cortical Destruction")).toBe(
      "Staging of Alzheimer-related cortical destruction",
    );
    expect(
      sentenceCase("Agro-Technology Information and Africa-Centered Development"),
    ).toBe("Agro-technology information and Africa-centered development");
    expect(
      sentenceCase("PySkyLumos: A Python-Based Polarized Skylight Simulator"),
    ).toBe("PySkyLumos: A Python-based polarized skylight simulator");
    expect(
      sentenceCase(
        "Delayed Hemolytic Transfusion Reaction due to Anti-Jk(a) and Anti-P1 Antibodies",
      ),
    ).toContain("due to");
    expect(
      sentenceCase(
        "Non-Existence Results for Stable Solutions to Weighted Elliptic Systems including Advection Terms",
      ),
    ).toBe(
      "Non-existence results for stable solutions to weighted elliptic systems including advection terms",
    );
    expect(
      sentenceCase(
        "Optimized Mobile Edge Computing Framework for IoT based Medical Sensor Network Nodes",
      ),
    ).toBe(
      "Optimized mobile edge computing framework for IoT based medical sensor network nodes",
    );
    expect(titleCase("Lettres à un jeune poète")).toBe("Lettres à Un Jeune Poète");
    expect(titleCase("La vita è bella")).toBe("La Vita è Bella");
    expect(sentenceCase("Real‐World Databases in Diabetes: A Systematic Review")).toBe(
      "Real‐world databases in diabetes: A systematic review",
    );
    expect(sentenceCase("How to Interpret a Genome-wide Association Study")).toBe(
      "How to interpret a genome-wide association study",
    );
    expect(
      sentenceCase("Double-blind Placebo-controlled Trial of Pleconaril in Infants"),
    ).toBe("Double-blind placebo-controlled trial of pleconaril in infants");
    expect(
      sentenceCase("Burn Injuries and Skin Cancer: A Population-based Cohort Study"),
    ).toBe("Burn injuries and skin cancer: A population-based cohort study");
    expect(sentenceCase("A Case of Chronic Intestinal Pseudo-obstruction")).toBe(
      "A case of chronic intestinal pseudo-obstruction",
    );
    expect(sentenceCase("Development of Three-dimensional Observation Method")).toBe(
      "Development of three-dimensional observation method",
    );
    expect(
      sentenceCase("Interleukin-1α, Interleukin-1β and Interleukin-8 Gene Expression"),
    ).toBe("Interleukin-1α, interleukin-1β and interleukin-8 gene expression");
    expect(sentenceCase("A TUBERCLE-FREE HERD")).toBe("A TUBERCLE-FREE HERD");
    expect(sentenceCase("A POPULATION-BASED COHORT STUDY")).toBe(
      "A POPULATION-BASED COHORT STUDY",
    );
    expect(sentenceCase("X-Ray Diffraction in Liquids")).toBe(
      "X-ray diffraction in liquids",
    );
    expect(sentenceCase("E-Commerce Training")).toBe("E-commerce training");
    expect(sentenceCase("E-Learning in Taiwan's Higher Education")).toBe(
      "E-learning in taiwan's higher education",
    );
    expect(sentenceCase("Power in the Post-World War II Senate")).toBe(
      "Power in the post-World war II senate",
    );
    expect(sentenceCase("A History of African-American Literature")).toBe(
      "A history of African-American literature",
    );
    expect(sentenceCase("The Arab-Israeli Conflict")).toBe(
      "The Arab-Israeli conflict",
    );
    expect(sentenceCase("The Arab-Israeli conflict")).toBe(
      "The Arab-Israeli conflict",
    );
    expect(sentenceCase("The Israeli-Palestinian Conflict")).toBe(
      "The Israeli-Palestinian conflict",
    );
    expect(sentenceCase("Global Solutions of the Navier-Stokes Equations")).toBe(
      "Global solutions of the Navier-Stokes equations",
    );
    expect(sentenceCase("Global solutions of the Navier-Stokes equations")).toBe(
      "Global solutions of the Navier-Stokes equations",
    );
    expect(sentenceCase("Epidemiology of Epstein-Barr Virus Infection")).toBe(
      "Epidemiology of Epstein-Barr virus infection",
    );
    expect(sentenceCase("Medicine in the Greco-Roman World")).toBe(
      "Medicine in the Greco-Roman world",
    );
    expect(sentenceCase("The Rolls-Royce Story")).toBe("The Rolls-Royce story");
    expect(sentenceCase("The Social Theory of Claude Lévi-Strauss")).toBe(
      "The social theory of claude Lévi-Strauss",
    );
    expect(sentenceCase("Eva Gore-Booth")).toBe("Eva Gore-Booth");
    expect(sentenceCase("My Family and other Animals")).toBe(
      "My family and other animals",
    );
    expect(sentenceCase("The Lottery and other Stories")).toBe(
      "The lottery and other stories",
    );
    expect(sentenceCase("Producing Port-au-Prince")).toBe(
      "Producing Port-au-Prince",
    );
    expect(sentenceCase("City of Stoke-on-Trent")).toBe("City of Stoke-on-Trent");
    expect(sentenceCase("Shakespeare's Birthday, Stratford-upon-Avon")).toBe(
      "Shakespeare's birthday, Stratford-upon-Avon",
    );
    expect(sentenceCase("Roman remains at Stratford-upon-Avon")).toBe(
      "Roman remains at Stratford-upon-Avon",
    );
    expect(sentenceCase("Duchess of Newcastle-upon-Tyne")).toBe(
      "Duchess of Newcastle-upon-Tyne",
    );
    expect(sentenceCase("How Many Adults Are There in Winnie-the-Pooh?")).toBe(
      "How many adults are there in Winnie-the-Pooh?",
    );
    expect(sentenceCase("Aix-en-Provence and the Region")).toBe(
      "Aix-en-Provence and the region",
    );
    expect(sentenceCase("Saint-Germain-des-Prés")).toBe("Saint-Germain-des-Prés");
    expect(sentenceCase("Port-au-Prince after the earthquake")).toBe(
      "Port-au-Prince after the earthquake",
    );
    expect(sentenceCase("Stratford-Upon-Avon and the theatre")).toBe(
      "Stratford-Upon-Avon and the theatre",
    );
    expect(sentenceCase("Understanding Bias in Twitter-Based Intelligence Analysis")).toBe(
      "Understanding bias in Twitter-based intelligence analysis",
    );
    expect(
      sentenceCase("Port-au-Prince-Based Haitian Poetry"),
    ).toBe("Port-au-Prince-based haitian poetry");
    expect(sentenceCase("Cryptorchidism in Children with Zika-Related Microcephaly")).toBe(
      "Cryptorchidism in children with Zika-related microcephaly",
    );
    expect(sentenceCase("U.S. Latino Literature")).toBe("U.S. Latino literature");
    expect(sentenceCase("The Shaping of the U.S. Steel Corporation")).toBe(
      "The shaping of the U.S. Steel Corporation",
    );
    expect(sentenceCase("U.S. Census Bureau")).toBe("U.S. Census Bureau");
    expect(sentenceCase("U.N. Security Council")).toBe("U.N. Security Council");
    expect(sentenceCase("Venomous creatures of Australia")).toBe(
      "Venomous creatures of Australia",
    );
    expect(sentenceCase("The philosophy of Hegel")).toBe("The philosophy of Hegel");
    expect(sentenceCase("A dictionary of the English language")).toBe(
      "A dictionary of the English language",
    );
    expect(sentenceCase("Roman remains at Stratford-Upon-Avon")).toBe(
      "Roman remains at Stratford-Upon-Avon",
    );
    expect(sentenceCase("Producing Port\u2010au\u2010Prince")).toBe(
      "Producing Port\u2010au\u2010Prince",
    );
    expect(sentenceCase("The U.S. Open")).toBe("The U.S. Open");
    expect(sentenceCase("The U.S. Capitol")).toBe("The U.S. Capitol");
    expect(sentenceCase("The U.S. Virgin Islands")).toBe("The U.S. Virgin Islands");
    expect(sentenceCase("Hamlet. Ed. Robert S. Miola.")).toContain("Robert");
    expect(sentenceCase("Ed. Ann Thompson")).toContain("Ann");
  });
  it("converts headline titles that contain one scientific lowercase word", () => {
    expect(sentenceCase("Mycobacterium tuberculosis Drug Resistance")).toBe(
      "Mycobacterium tuberculosis drug resistance",
    );
    expect(sentenceCase("Drug Discovery in silico")).toBe(
      "Drug discovery in silico",
    );
    expect(sentenceCase("The great Gatsby")).toBe("The great Gatsby");
    expect(sentenceCase("The Cambridge companion to Shakespeare")).toBe(
      "The Cambridge companion to Shakespeare",
    );
  });
  it("keeps Near East and similar adjective uses in title case", () => {
    expect(titleCase("A History of the Ancient Near East")).toBe(
      "A History of the Ancient Near East",
    );
    expect(titleCase("Journal of Near Eastern Studies")).toBe(
      "Journal of Near Eastern Studies",
    );
    expect(titleCase("The Outside World")).toBe("The Outside World");
    expect(titleCase("The Inside Story of Enron")).toBe(
      "The Inside Story of Enron",
    );
    expect(titleCase("Twenty Thousand Leagues under the Sea")).toBe(
      "Twenty Thousand Leagues under the Sea",
    );
    expect(titleCase("The Inside of the Cup")).toBe("The Inside of the Cup");
    expect(titleCase("A View from the Outside In")).toBe(
      "A View from the Outside In",
    );
    expect(titleCase("The Near and Distant Past")).toBe(
      "The Near and Distant Past",
    );
    expect(titleCase("1001 Books You Must Read Before You Die")).toBe(
      "1001 Books You Must Read Before You Die",
    );
    expect(titleCase("What Happens After We Die")).toBe(
      "What Happens After We Die",
    );
    expect(titleCase("Judgment under Uncertainty: Heuristics and Biases")).toBe(
      "Judgment under Uncertainty: Heuristics and Biases",
    );
    expect(titleCase("No Child Left Behind and the Public Schools")).toBe(
      "No Child Left Behind and the Public Schools",
    );
    expect(titleCase("What Goes Around Comes Around")).toBe(
      "What Goes Around Comes Around",
    );
    expect(titleCase("Fooling Around with Words")).toBe(
      "Fooling Around with Words",
    );
    expect(titleCase("Getting Along with Others")).toBe(
      "Getting Along with Others",
    );
  });
  it("keeps capital initials and quoted title starts", () => {
    expect(titleCase("The Worlds of Robert A. Heinlein")).toBe(
      "The Worlds of Robert A. Heinlein",
    );
    expect(titleCase("The Letters of W. A. Mozart")).toBe(
      "The Letters of W. A. Mozart",
    );
    expect(titleCase("Charles A. Beard and the Constitution")).toBe(
      "Charles A. Beard and the Constitution",
    );
    expect(titleCase("The A* Algorithm in Practice")).toBe(
      "The A* Algorithm in Practice",
    );
    expect(titleCase("The A+ Student")).toBe("The A+ Student");
    expect(titleCase('Another Look at "The Yellow Wallpaper"')).toBe(
      'Another Look at "The Yellow Wallpaper"',
    );
    expect(titleCase("Myth and Ritual in “The Waste Land”")).toBe(
      "Myth and Ritual in “The Waste Land”",
    );
    expect(titleCase("Race in 'A Raisin in the Sun'")).toBe(
      "Race in 'A Raisin in the Sun'",
    );
    expect(titleCase("Home (A Novel)")).toBe("Home (A Novel)");
    expect(sentenceCase('Another Look at "The Yellow Wallpaper"')).toBe(
      'Another look at "The yellow wallpaper"',
    );
  });
  it("keeps hyphenated proper names and ordinary compounds apart", () => {
    expect(sentenceCase("The Anglo-Saxon Chronicle")).toBe(
      "The Anglo-Saxon chronicle",
    );
    expect(sentenceCase("Observation of Bose-Einstein Condensation in a Dilute Atomic Vapor")).toBe(
      "Observation of Bose-Einstein condensation in a dilute atomic vapor",
    );
    expect(sentenceCase("The Franco-Prussian War")).toBe("The Franco-Prussian war");
    expect(sentenceCase("The Merriam-Webster Dictionary")).toBe(
      "The Merriam-Webster dictionary",
    );
    expect(sentenceCase("The Philosophy of Jean-Paul Sartre")).toBe(
      "The philosophy of Jean-Paul sartre",
    );
    expect(sentenceCase("High-Speed Rail in Europe")).toBe(
      "High-speed rail in europe",
    );
  });
  it("leaves a typed lowercase i in non-English titles", () => {
    expect(sentenceCase("Ogniem i mieczem")).toBe("Ogniem i mieczem");
    expect(sentenceCase("Zbrodnia i kara")).toBe("Zbrodnia i kara");
    expect(sentenceCase("Tutti i racconti")).toBe("Tutti i racconti");
    expect(sentenceCase("Why I Am No Longer Talking")).toBe(
      "Why I am no longer talking",
    );
  });
  it("does not capitalize small words after journal abbreviations", () => {
    expect(titleCase("Proc. of the National Academy of Sciences")).toBe(
      "Proc. of the National Academy of Sciences",
    );
    expect(titleCase("Bull. of the World Health Organization")).toBe(
      "Bull. of the World Health Organization",
    );
    expect(titleCase("Brown v. Bd. of Education")).toBe(
      "Brown v. Bd. of Education",
    );
    expect(titleCase("Warner Bros. and the Making of Hollywood")).toBe(
      "Warner Bros. and the Making of Hollywood",
    );
  });
  it("capitalizes added prepositions when the title is not headline case", () => {
    expect(titleCase("What goes around comes around")).toBe(
      "What Goes Around Comes Around",
    );
    expect(titleCase("No child left behind act")).toBe(
      "No Child Left Behind Act",
    );
    expect(titleCase("Getting along with others")).toBe(
      "Getting Along with Others",
    );
    expect(titleCase("No Child Left Behind is Failing Our Schools")).toBe(
      "No Child Left Behind Is Failing Our Schools",
    );
  });
  it("keeps bracketed labels and closing punctuation edges", () => {
    expect(sentenceCase("The Shining [Film]")).toBe("The shining [Film]");
    expect(titleCase('Why "Lean In" Failed Women')).toBe(
      'Why "Lean In" Failed Women',
    );
    expect(titleCase("The 'Carry On' Companion")).toBe(
      "The 'Carry On' Companion",
    );
    expect(titleCase("Get Up; Stand Up")).toBe("Get Up; Stand Up");
  });
  it("converts headline titles that contain a lowercase skip word", () => {
    expect(
      sentenceCase(
        "Distributed Representations of Words and Phrases and their Compositionality",
      ),
    ).toBe(
      "Distributed representations of words and phrases and their compositionality",
    );
    expect(sentenceCase("Order out of Chaos")).toBe("Order out of chaos");
    expect(sentenceCase("Attention is All You Need")).toBe(
      "Attention is all you need",
    );
    expect(sentenceCase("Critical Perspectives on bell hooks")).toBe(
      "Critical Perspectives on bell hooks",
    );
  });
  it("capitalizes a subtitle that starts with a small word", () => {
    expect(titleCase("A Brief History of Time: From the Big Bang to Black Holes")).toBe(
      "A Brief History of Time: From the Big Bang to Black Holes",
    );
    expect(sentenceCase("A Brief History of Time: From the Big Bang to Black Holes")).toBe(
      "A brief history of time: From the big bang to black holes",
    );
    expect(titleCase("Robert A. Heinlein: In Dialogue with His Century")).toBe(
      "Robert A. Heinlein: In Dialogue with His Century",
    );
    expect(titleCase("Malcolm X: By Any Means Necessary")).toBe(
      "Malcolm X: By Any Means Necessary",
    );
  });
  it("lowercases ordinary hyphenated compounds and keeps proper-name compounds", () => {
    expect(sentenceCase("Self-Reliance")).toBe("Self-reliance");
    expect(sentenceCase("Human-Computer Interaction")).toBe(
      "Human-computer interaction",
    );
    expect(sentenceCase("Problem-Solving Skills in Children")).toBe(
      "Problem-solving skills in children",
    );
    expect(sentenceCase("Post-Traumatic Stress Disorder in Veterans")).toBe(
      "Post-traumatic stress disorder in veterans",
    );
    expect(sentenceCase("Anti-Intellectualism in American Life")).toBe(
      "Anti-intellectualism in american life",
    );
    expect(sentenceCase("Anti-American Sentiment")).toBe(
      "Anti-American sentiment",
    );
    expect(sentenceCase("Trans-Atlantic Trade")).toBe("Trans-Atlantic trade");
    expect(sentenceCase("Cost-Benefit Analysis: Concepts and Practice")).toBe(
      "Cost-benefit analysis: Concepts and practice",
    );
    expect(sentenceCase("Face-to-Face Interaction")).toBe(
      "Face-to-face interaction",
    );
    expect(sentenceCase("Peer-to-Peer Lending")).toBe("Peer-to-peer lending");
    expect(sentenceCase("End-to-End Encryption")).toBe("End-to-end encryption");
    expect(sentenceCase("Business-to-Business Sales")).toBe(
      "Business-to-business sales",
    );
    expect(sentenceCase("Peer\u2010to\u2010Peer Lending")).toBe(
      "Peer\u2010to\u2010peer lending",
    );
    expect(sentenceCase("Layer-by-Layer Decorated Nanoscale")).toBe(
      "Layer-by-layer decorated nanoscale",
    );
    expect(sentenceCase("Introduction: Close-to-Practice Research")).toBe(
      "Introduction: Close-to-practice research",
    );
    expect(sentenceCase("A Placebo-Controlled Trial of Aspirin")).toBe(
      "A placebo-controlled trial of aspirin",
    );
    expect(sentenceCase("The D.C. Circuit Court Decision")).toBe(
      "The D.C. Circuit Court decision",
    );
    expect(sentenceCase("The U.S. Trade Representative")).toBe(
      "The U.S. Trade Representative",
    );
    expect(sentenceCase("A Systematic Review and Meta-Analysis")).toBe(
      "A systematic review and meta-analysis",
    );
    expect(sentenceCase("A History of Nineteenth-Century Literature")).toBe(
      "A history of nineteenth-century literature",
    );
    expect(sentenceCase("A Study of End-of-Life Care")).toBe(
      "A study of end-of-life care",
    );
    expect(sentenceCase("The Go-Between")).toBe("The go-between");
    expect(titleCase("Letters of Keats. Ed. Robert Gittings")).toBe(
      "Letters of Keats. Ed. Robert Gittings",
    );
    expect(sentenceCase("The D-Day Landings in Normandy")).toBe(
      "The D-Day landings in normandy",
    );
    expect(sentenceCase("A history of D-Day")).toBe("A history of D-Day");
    expect(sentenceCase("The X-Files: Ground Zero")).toBe(
      "The X-Files: Ground zero",
    );
    expect(sentenceCase("Astonishing X-Men: Gifted")).toBe(
      "Astonishing X-Men: Gifted",
    );
    expect(sentenceCase("Joyce and the G-Men")).toBe("Joyce and the G-Men");
    expect(sentenceCase("Divacancy in 4H-SiC")).toBe("Divacancy in 4H-SiC");
    expect(
      sentenceCase("Lung image segmentation with improved U-Net, V-Net and Seg-Net techniques"),
    ).toBe("Lung image segmentation with improved U-Net, V-Net and Seg-Net techniques");
    expect(sentenceCase("The T-Mobile Merger")).toBe("The T-Mobile merger");
    expect(sentenceCase("The A-Team")).toBe("The A-Team");
    expect(sentenceCase("T-shirts in Summer")).toBe("T-shirts in summer");
    expect(sentenceCase("Over-the-Counter Contraceptives")).toBe(
      "Over-the-counter contraceptives",
    );
    expect(sentenceCase("On-the-Job Training")).toBe("On-the-job training");
    expect(sentenceCase("Off-the-Shelf Software")).toBe("Off-the-shelf software");
    expect(sentenceCase("Man-in-the-Middle Attack")).toBe(
      "Man-in-the-middle attack",
    );
    expect(sentenceCase("Behind-the-Scenes Intelligence")).toBe(
      "Behind-the-scenes intelligence",
    );
    expect(sentenceCase("One-on-One Instruction")).toBe("One-on-one instruction");
    expect(sentenceCase("Middle-of-the-Road Housing Proposals")).toBe(
      "Middle-of-the-road housing proposals",
    );
    expect(sentenceCase("City of Stoke-on-Trent")).toBe("City of Stoke-on-Trent");
    expect(sentenceCase("Stow-on-the-Wold and the Hills")).toBe(
      "Stow-on-the-Wold and the hills",
    );
    expect(sentenceCase("Carmel-by-the-Sea")).toBe("Carmel-by-the-Sea");
    expect(sentenceCase("African-American Literature")).toBe(
      "African-American literature",
    );
    expect(sentenceCase("Navier-Stokes Equations")).toBe(
      "Navier-Stokes equations",
    );
    expect(sentenceCase("The Fossil Flora of Clacton-on-Sea")).toBe(
      "The fossil flora of Clacton-on-Sea",
    );
    expect(sentenceCase("Tournaments at Berwick-on-Tweed")).toBe(
      "Tournaments at Berwick-on-Tweed",
    );
    expect(sentenceCase("Trade Unions and the Engineering Industry Dispute at Barrow-in-Furness, 1897–98")).toBe(
      "Trade unions and the engineering industry dispute at Barrow-in-Furness, 1897–98",
    );
    expect(sentenceCase("C-Reactive Protein and Cardiovascular Disease")).toBe(
      "C-reactive protein and cardiovascular disease",
    );
    expect(sentenceCase("T-Cell Receptor Signaling")).toBe(
      "T-cell receptor signaling",
    );
    expect(sentenceCase("B-Cell Lymphoma")).toBe("B-cell lymphoma");
    expect(sentenceCase("K-Means Clustering")).toBe("K-means clustering");
    expect(sentenceCase("E-Cigarettes and Cigarettes")).toBe(
      "E-cigarettes and cigarettes",
    );
    expect(sentenceCase("Introduction: B-Cell Lymphoma")).toBe(
      "Introduction: B-cell lymphoma",
    );
    expect(sentenceCase("Protein-Protein Interactions")).toBe(
      "Protein-protein interactions",
    );
    expect(sentenceCase("Mother-Infant Bond")).toBe("Mother-infant bond");
    expect(sentenceCase("The Mercedes-Benz S-Class")).toBe(
      "The Mercedes-Benz S-Class",
    );
    expect(sentenceCase("Calculus With the Hewlett-Packard-48")).toBe(
      "Calculus with the Hewlett-Packard-48",
    );
    expect(sentenceCase("The Royal Botanic Gardens, Port-of-Spain")).toBe(
      "The royal botanic gardens, Port-of-Spain",
    );
    expect(sentenceCase("Rhodes' Cape-to-Cairo Strategy")).toBe(
      "Rhodes' Cape-to-Cairo strategy",
    );
    expect(sentenceCase("A Beaker from Bourton-on-the-Water, Gloucestershire")).toBe(
      "A beaker from Bourton-on-the-Water, gloucestershire",
    );
    expect(sentenceCase("Paris-to-Dakar Rally")).toBe("Paris-to-Dakar rally");
    expect(sentenceCase("Point-of-Care Testing")).toBe("Point-of-care testing");
    expect(sentenceCase("Coast-to-Coast Travel")).toBe("Coast-to-coast travel");
    expect(sentenceCase("Proof-of-Concept Study")).toBe("Proof-of-concept study");
    expect(sentenceCase("State-of-the-Art Methods")).toBe("State-of-the-art methods");
    expect(sentenceCase("An Enquiry concerning Human Understanding")).toBe(
      "An enquiry concerning human understanding",
    );
    expect(sentenceCase("A Letter concerning Toleration")).toBe(
      "A letter concerning toleration",
    );
    expect(sentenceCase("Dialogues concerning Natural Religion")).toBe(
      "Dialogues concerning natural religion",
    );
    expect(sentenceCase("Notes regarding Climate Policy")).toBe(
      "Notes regarding climate policy",
    );
    expect(sentenceCase("Is Low Fertility a Twenty-First-Century Demographic Crisis?")).toBe(
      "Is low fertility a twenty-first-century demographic crisis?",
    );
    expect(sentenceCase("Word-of-Mouth Marketing")).toBe("Word-of-mouth marketing");
    expect(sentenceCase("Time-of-Flight Mass Spectrometry")).toBe(
      "Time-of-flight mass spectrometry",
    );
    expect(sentenceCase("Text-to-Speech Synthesis")).toBe("Text-to-speech synthesis");
    expect(sentenceCase("Lab-on-a-Chip Devices")).toBe("Lab-on-a-chip devices");
    expect(sentenceCase("Cradle-to-Grave Carbon Impacts")).toBe(
      "Cradle-to-grave carbon impacts",
    );
    expect(sentenceCase("Cash-in-Hand Work")).toBe("Cash-in-hand work");
    expect(sentenceCase("Farm-to-Table Desserts")).toBe("Farm-to-table desserts");
    expect(sentenceCase("Mothers-in-Law and Daughters-in-Law")).toBe(
      "Mothers-in-law and daughters-in-law",
    );
    expect(sentenceCase("Pay-As-You-Go Billing")).toBe("Pay-as-you-go billing");
    expect(sentenceCase("Hit-or-Miss Outcomes")).toBe("Hit-or-miss outcomes");
    expect(sentenceCase("Non-Zero-Sum Games")).toBe("Non-zero-sum games");
    expect(sentenceCase("Single-Cell-RNA Sequencing")).toBe(
      "Single-cell-RNA sequencing",
    );
    expect(sentenceCase("COVID-19-Related Hospitalizations")).toBe(
      "COVID-19-related hospitalizations",
    );
    expect(sentenceCase("Port-of-Spain and the Harbour")).toBe(
      "Port-of-Spain and the harbour",
    );
    expect(sentenceCase("Aix-en-Provence and the Region")).toBe(
      "Aix-en-Provence and the region",
    );
    expect(sentenceCase("Stratford-upon-Avon: A Short History")).toBe(
      "Stratford-upon-Avon: A short history",
    );
    expect(sentenceCase("Roses. The Time-Life Encyclopedia of Gardening")).toBe(
      "Roses. The Time-Life encyclopedia of gardening",
    );
    expect(sentenceCase("Voluntary Hospitals of Southend-On-sea 1887-1948")).toBe(
      "Voluntary hospitals of Southend-On-sea 1887-1948",
    );
    expect(sentenceCase("Arbitration Agreement according to Indonesian Law")).toBe(
      "Arbitration agreement according to indonesian law",
    );
    expect(sentenceCase("Law and Ethics according to Nature")).toBe(
      "Law and ethics according to nature",
    );
    expect(sentenceCase("Rule 50(b): Judgment notwithstanding the Verdict")).toBe(
      "Rule 50(b): Judgment notwithstanding the verdict",
    );
    expect(sentenceCase("Is this France?")).toBe("Is this France?");
    expect(sentenceCase("Who sees Rome?")).toBe("Who sees Rome?");
    expect(sentenceCase("It cannot be France")).toBe("It cannot be France");
    expect(sentenceCase("Gifts given to Rome")).toBe("Gifts given to Rome");
    expect(sentenceCase("Commanders-in-Chief and Their Advisors")).toBe(
      "Commanders-in-chief and their advisors",
    );
    // French-derived ordinary compounds at start, after colon, and mid-title (NFC & NFD)
    expect(sentenceCase("Fin-de-Siècle Vienna: Politics and Culture")).toBe(
      "Fin-de-siècle vienna: Politics and culture",
    );
    expect(sentenceCase("Fin-de-Sie\u0300cle Scotland")).toBe(
      "Fin-de-sie\u0300cle scotland",
    );
    expect(sentenceCase("The Matter of Form: Fin-de-Siècle Illustrated Poetry")).toBe(
      "The matter of form: Fin-de-siècle illustrated poetry",
    );
    expect(sentenceCase("Literature in Fin-de-Siècle Paris")).toBe(
      "Literature in fin-de-siècle paris",
    );
    expect(sentenceCase("Mise-en-Scène and Meaning")).toBe(
      "Mise-en-scène and meaning",
    );
    expect(sentenceCase("Film Style: Mise-en-Scène in Practice")).toBe(
      "Film style: Mise-en-scène in practice",
    );
    expect(sentenceCase("Notes on Mise-en-Scène and Editing")).toBe(
      "Notes on mise-en-scène and editing",
    );
    expect(sentenceCase("Cul-de-Sac Living")).toBe("Cul-de-sac living");
    expect(sentenceCase("Urban Design: Cul-de-Sac Reconstruction")).toBe(
      "Urban design: Cul-de-sac reconstruction",
    );
    expect(sentenceCase("Living on a Cul-de-Sac Street")).toBe(
      "Living on a cul-de-sac street",
    );
    expect(sentenceCase("Tour-de-Force Performances")).toBe(
      "Tour-de-force performances",
    );
    expect(sentenceCase("Carte-de-Visite Photography")).toBe(
      "Carte-de-visite photography",
    );
    expect(sentenceCase("Pas-de-Deux Choreography")).toBe(
      "Pas-de-deux choreography",
    );
    expect(sentenceCase("Fleur-de-Lis Motifs")).toBe("Fleur-de-lis motifs");
    expect(sentenceCase("Cri-de-Coeur Letters")).toBe("Cri-de-coeur letters");
    expect(sentenceCase("Sur-le-Champ Decisions")).toBe(
      "Sur-le-champ decisions",
    );
    expect(sentenceCase("Avant-la-Lettre Modernism")).toBe(
      "Avant-la-lettre modernism",
    );
    expect(sentenceCase("Pomme-de-Terre Farming")).toBe(
      "Pomme-de-terre farming",
    );
    // Unlisted Romance-joined ordinary compounds default to lowercase at title/subtitle start
    expect(
      sentenceCase(
        "Cri-du-Chat Syndrome: Revealing a Familial Atypical Deletion in 5p",
      ),
    ).toBe("Cri-du-chat syndrome: Revealing a familial atypical deletion in 5p");
    expect(
      sentenceCase(
        "Café-au-Lait Macules: Are These Markers of Neoplasia of Genetic Origin?",
      ),
    ).toBe("Café-au-lait macules: Are these markers of neoplasia of genetic origin?");
    expect(
      sentenceCase("Cafe-au-Lait Spots of the Fundus in Neurofibromatosis"),
    ).toBe("Cafe-au-lait spots of the fundus in neurofibromatosis");
    expect(sentenceCase("Auto-da-Fé and Procession")).toBe(
      "Auto-da-fé and procession",
    );
    expect(
      sentenceCase("Computer Studies of Baccarat, I: Chemin-De-Fer"),
    ).toBe("Computer studies of baccarat, I: Chemin-de-fer");
    expect(sentenceCase("Pot-au-Feu Recipes")).toBe("Pot-au-feu recipes");
    expect(sentenceCase("Vol-au-Vent Pastries")).toBe("Vol-au-vent pastries");
    expect(sentenceCase("Arc-en-Ciel Optics")).toBe("Arc-en-ciel optics");
    expect(sentenceCase("Croix-de-Guerre Recipients")).toBe(
      "Croix-de-guerre recipients",
    );
    expect(sentenceCase("Coup-de-Foudre in Fiction")).toBe(
      "Coup-de-foudre in fiction",
    );
    expect(sentenceCase("Crème-de-Menthe Cocktails")).toBe(
      "Crème-de-menthe cocktails",
    );
    expect(sentenceCase("Crêpe-de-Chine Fabrics")).toBe(
      "Crêpe-de-chine fabrics",
    );
    expect(sentenceCase("Valet-de-Chambre Memoirs")).toBe(
      "Valet-de-chambre memoirs",
    );
    expect(sentenceCase("Lettre-de-Cachet Petitions")).toBe(
      "Lettre-de-cachet petitions",
    );
    expect(sentenceCase("Rez-de-Chaussée Architecture")).toBe(
      "Rez-de-chaussée architecture",
    );
    expect(sentenceCase("Mal-de-Debarquement Syndrome")).toBe(
      "Mal-de-debarquement syndrome",
    );
    expect(sentenceCase("Cul-de-Sacs in Suburbia")).toBe(
      "Cul-de-sacs in suburbia",
    );
    expect(sentenceCase("Fin-de-Siècle's Legacy in Art")).toBe(
      "Fin-de-siècle's legacy in art",
    );
    expect(sentenceCase("The Fin-de-Siècle's Legacy in Art")).toBe(
      "The fin-de-siècle's legacy in art",
    );
    // Place names with strict joiners or place-name prefixes still keep capitals
    expect(sentenceCase("Saint-Denis-en-Val and the Loire")).toBe(
      "Saint-Denis-en-Val and the loire",
    );
    expect(sentenceCase("Val-de-Marne Urban Planning")).toBe(
      "Val-de-Marne urban planning",
    );
    expect(sentenceCase("Île-de-France Demographics")).toBe(
      "Île-de-France demographics",
    );
    expect(sentenceCase("Frankfurt-am-Main in 1848")).toBe(
      "Frankfurt-am-Main in 1848",
    );
    expect(sentenceCase("Notre-Dame-des-Landes Protests")).toBe(
      "Notre-Dame-des-Landes protests",
    );
    expect(sentenceCase("Pas-de-Calais Coal Mining")).toBe(
      "Pas-de-Calais coal mining",
    );
    // Numbered chapter prefixes preserve first capital of ordinary compounds
    expect(sentenceCase("1. Fin-de-Siècle Gothic")).toBe(
      "1. Fin-de-siècle gothic",
    );
    expect(sentenceCase("Vol. 2. Mise-en-Scène Studies")).toBe(
      "Vol. 2. Mise-en-scène studies",
    );
    expect(sentenceCase("1. Peer-to-Peer Lending")).toBe(
      "1. Peer-to-peer lending",
    );
    expect(sentenceCase("Deciding whether Children Should Vote")).toBe(
      "Deciding whether children should vote",
    );
    expect(
      sentenceCase(
        "HIV Mathematical Model considering Antiretroviral Administration",
      ),
    ).toBe("HIV mathematical model considering antiretroviral administration");
    expect(sentenceCase("Slaughterhouse-Five")).toBe("Slaughterhouse-five");
    expect(sentenceCase("Same-Sex Unions in Premodern Europe")).toBe(
      "Same-sex unions in premodern europe",
    );
    expect(sentenceCase("A History of Anti-Semitism")).toBe(
      "A history of Anti-Semitism",
    );
    expect(sentenceCase("The Art of the Pre-Raphaelites")).toBe(
      "The art of the Pre-Raphaelites",
    );
    expect(sentenceCase("Treatment of Non-Hodgkin's Lymphoma")).toBe(
      "Treatment of Non-Hodgkin's lymphoma",
    );
    expect(sentenceCase("The Trans-Siberian Railway")).toBe(
      "The Trans-Siberian railway",
    );
  });
  it("keeps typed small words after a period, bang, question mark, or dash", () => {
    expect(titleCase("Dist. of Columbia v. Heller")).toBe(
      "Dist. of Columbia v. Heller",
    );
    expect(titleCase("Brown v. Bd. of Educ. of Topeka")).toBe(
      "Brown v. Bd. of Educ. of Topeka",
    );
    expect(titleCase("Trans. of the American Mathematical Society")).toBe(
      "Trans. of the American Mathematical Society",
    );
    expect(titleCase("Jeopardy! and Philosophy")).toBe(
      "Jeopardy! and Philosophy",
    );
    expect(titleCase("What Is Art? and Essays on Art")).toBe(
      "What Is Art? and Essays on Art",
    );
    expect(titleCase("The Rise — and Fall — of the Third Reich")).toBe(
      "The Rise — and Fall — of the Third Reich",
    );
  });
  it("converts headline titles that contain lowercase function words", () => {
    expect(sentenceCase("The Machine that Changed the World")).toBe(
      "The machine that changed the world",
    );
    expect(sentenceCase("What to Expect when You're Expecting")).toBe(
      "What to expect when you're expecting",
    );
    expect(sentenceCase("Effects of Caffeine on Neurons in vitro")).toBe(
      "Effects of caffeine on neurons in vitro",
    );
    expect(sentenceCase("Handbook of Mathematics, second edition")).toBe(
      "Handbook of mathematics, second edition",
    );
    expect(sentenceCase("The Shining [film]")).toBe("The shining [film]");
    expect(sentenceCase("Carcinoma in situ of the Breast")).toBe(
      "Carcinoma in situ of the breast",
    );
    expect(sentenceCase("I Know why the Caged Bird Sings")).toBe(
      "I know why the caged bird sings",
    );
    expect(sentenceCase("The Sun also Rises")).toBe("The sun also rises");
  });
  it("capitalizes a typed capital after a question mark, bang, or dash", () => {
    expect(
      sentenceCase(
        "Are Emily and Greg More Employable Than Lakisha and Jamal? A Field Experiment on Labor Market Discrimination",
      ),
    ).toContain("? A field experiment on labor market discrimination");
    expect(
      sentenceCase("Is Google Making Us Stupid? What the Internet Is Doing to Our Brains"),
    ).toContain("? What the internet is doing to our brains");
    expect(sentenceCase("Cognitive Dissonance — A Review")).toBe(
      "Cognitive dissonance — A review",
    );
    expect(sentenceCase("Social Media and Adolescent Well-being")).toBe(
      "Social media and adolescent well-being",
    );
    expect(sentenceCase("A Study of Post-war Britain")).toBe(
      "A study of post-war britain",
    );
    expect(sentenceCase("Sgt. Pepper's Lonely Hearts Club Band")).toBe(
      "Sgt. Pepper's lonely hearts club band",
    );
    expect(sentenceCase("The Memoirs of Gen. Grant")).toBe(
      "The memoirs of Gen. Grant",
    );
  });
  it("keeps a name after Mt. Ft. and Rev.", () => {
    expect(sentenceCase("Mt. Everest: The Untold Story")).toBe(
      "Mt. Everest: The untold story",
    );
    expect(sentenceCase("Ft. Lauderdale and the Coast")).toBe(
      "Ft. Lauderdale and the coast",
    );
    expect(sentenceCase("Rev. Jesse Jackson and Politics")).toBe(
      "Rev. Jesse jackson and politics",
    );
  });
  it("ignores edition words when detecting headline case", () => {
    expect(sentenceCase("The Elements of Style, 4th ed.")).toBe(
      "The elements of style, 4th ed.",
    );
    expect(sentenceCase("Handbook of Qualitative Research, 3rd ed.")).toBe(
      "Handbook of qualitative research, 3rd ed.",
    );
    expect(sentenceCase("Principles of Economics (8th edition)")).toBe(
      "Principles of economics (8th edition)",
    );
  });
  it("matches expected casing on a fixed list of real titles", () => {
    const cases: Array<[string, string, string]> = [
      ["The Anglo-Saxon Chronicle", "The Anglo-Saxon Chronicle", "The Anglo-Saxon chronicle"],
      ["Ogniem i mieczem", "Ogniem I Mieczem", "Ogniem i mieczem"],
      ["Proc. of the National Academy of Sciences", "Proc. of the National Academy of Sciences", "Proc. of the national academy of sciences"],
      ["What Goes Around Comes Around", "What Goes Around Comes Around", "What goes around comes around"],
      ["The Shining [Film]", "The Shining [Film]", "The shining [Film]"],
      ['Why "Lean In" Failed Women', 'Why "Lean In" Failed Women', 'Why "Lean in" failed women'],
      ["Robert A. Heinlein", "Robert A. Heinlein", "Robert a. Heinlein"],
      ["V. S. Naipaul: A Materialist Reading", "V. S. Naipaul: A Materialist Reading", "V. S. Naipaul: A materialist reading"],
      ["A Brief History of Time: From the Big Bang to Black Holes", "A Brief History of Time: From the Big Bang to Black Holes", "A brief history of time: From the big bang to black holes"],
      ["Robert A. Heinlein: In Dialogue with His Century", "Robert A. Heinlein: In Dialogue with His Century", "Robert a. Heinlein: In dialogue with his century"],
      ["Malcolm X: By Any Means Necessary", "Malcolm X: By Any Means Necessary", "Malcolm X: By any means necessary"],
      ["Self-Reliance", "Self-Reliance", "Self-reliance"],
      ["Human-Computer Interaction", "Human-Computer Interaction", "Human-computer interaction"],
      ["Anti-American Sentiment", "Anti-American Sentiment", "Anti-American sentiment"],
      ["Mt. Everest: The Untold Story", "Mt. Everest: The Untold Story", "Mt. Everest: The untold story"],
      ["The Elements of Style, 4th ed.", "The Elements of Style, 4th ed.", "The elements of style, 4th ed."],
      ["Cost-Benefit Analysis: Concepts and Practice", "Cost-Benefit Analysis: Concepts and Practice", "Cost-benefit analysis: Concepts and practice"],
      ["A History of Anti-Semitism", "A History of Anti-Semitism", "A history of Anti-Semitism"],
      ["Jeopardy! and Philosophy", "Jeopardy! and Philosophy", "Jeopardy! and philosophy"],
      ["The Machine that Changed the World", "The Machine That Changed the World", "The machine that changed the world"],
      ["Dist. of Columbia v. Heller", "Dist. of Columbia v. Heller", "Dist. of columbia v. Heller"],
    ];
    for (const [input, mla, apa] of cases) {
      expect(titleCase(input)).toBe(mla);
      expect(sentenceCase(input)).toBe(apa);
    }
  });
  it("keeps a Roman numeral V", () => {
    expect(titleCase("Henry V and the Conquest of France")).toBe(
      "Henry V and the Conquest of France",
    );
    expect(titleCase("Henry V in Context")).toBe("Henry V in Context");
    expect(titleCase("Charles V and the Castilian Assembly")).toBe(
      "Charles V and the Castilian Assembly",
    );
  });
  it("capitalizes van, den, and bin when they are ordinary words", () => {
    expect(titleCase("how to build a den in the woods")).toBe(
      "How to Build a Den in the Woods",
    );
    expect(titleCase("the recycling bin murders")).toBe("The Recycling Bin Murders");
    expect(titleCase("a van full of cats")).toBe("A Van Full of Cats");
    expect(titleCase("Crime: van thefts in London")).toBe(
      "Crime: Van Thefts in London",
    );
  });
});

describe("sentenceCase", () => {
  it("capitalizes only the first word", () => {
    expect(sentenceCase("the lord of the rings")).toBe("The lord of the rings");
  });
  it("re-capitalizes after a colon", () => {
    expect(sentenceCase("a study: the second part")).toBe("A study: The second part");
  });
  it("preserves all-caps acronyms but lowercases leading-capital-only interior words", () => {
    // The acronym HTML is kept; "Web" (only a leading capital) cannot be told
    // apart from a sentence-initial capital, so it is lowercased — APA sentence
    // case lowercases common nouns anyway.
    expect(sentenceCase("understanding HTML and the Web")).toBe(
      "Understanding HTML and the web",
    );
  });
  it("keeps a leading acronym intact", () => {
    expect(sentenceCase("MLA formatting and style guide")).toBe(
      "MLA formatting and style guide",
    );
    expect(sentenceCase("APA 7 quick guide")).toBe("APA 7 quick guide");
  });
  it("converts headline case on ordinary titles", () => {
    expect(sentenceCase("Silent Spring")).toBe("Silent spring");
    expect(sentenceCase("Introduction to Quantum Mechanics")).toBe(
      "Introduction to quantum mechanics",
    );
    expect(sentenceCase("Climate Change and Global Health Outcomes")).toBe(
      "Climate change and global health outcomes",
    );
    expect(sentenceCase("Attention Is All You Need")).toBe(
      "Attention is all you need",
    );
    expect(sentenceCase("MLA Citations: Overview")).toBe("MLA citations: Overview");
    expect(sentenceCase("A History of New York")).toBe("A history of new york");
    expect(sentenceCase("The March of Folly")).toBe("The march of folly");
    expect(sentenceCase("What We May Become")).toBe("What we may become");
    expect(sentenceCase("What I Talk About When I Talk About Running")).toBe(
      "What I talk about when I talk about running",
    );
    expect(sentenceCase("Hepatitis B Vaccination")).toBe("Hepatitis B vaccination");
    expect(sentenceCase("The Relationship between Stress and Memory")).toBe(
      "The relationship between stress and memory",
    );
    expect(sentenceCase("The Truth about Stories")).toBe("The truth about stories");
    expect(sentenceCase("Much Ado about Nothing")).toBe("Much ado about nothing");
    expect(sentenceCase("Twenty Thousand Leagues under the Sea")).toBe(
      "Twenty thousand leagues under the sea",
    );
    expect(sentenceCase("Life after Death")).toBe("Life after death");
    expect(sentenceCase("Learning Transferable Models without Supervision")).toBe(
      "Learning transferable models without supervision",
    );
    expect(sentenceCase("Women Writers of the 19th Century")).toBe(
      "Women writers of the 19th century",
    );
    expect(sentenceCase("Introduction to Algorithms, 3rd Edition")).toBe(
      "Introduction to algorithms, 3rd edition",
    );
    expect(sentenceCase("How the iPhone Changed Everything")).toBe(
      "How the iPhone changed everything",
    );
    expect(sentenceCase("The Promise of mRNA Vaccines")).toBe(
      "The promise of mRNA vaccines",
    );
    expect(sentenceCase("Race Relations since the Civil War")).toBe(
      "Race relations since the civil war",
    );
    expect(sentenceCase("Life throughout History")).toBe("Life throughout history");
    expect(sentenceCase("Nature versus Nurture")).toBe("Nature versus nurture");
    expect(sentenceCase("More than a Feeling")).toBe("More than a feeling");
    expect(sentenceCase("Cognitive-Behavioral Therapy for Depression")).toBe(
      "Cognitive-behavioral therapy for depression",
    );
    expect(sentenceCase("Evidence-Based Practice in Nursing")).toBe(
      "Evidence-based practice in nursing",
    );
    expect(sentenceCase("The Effects of Long-Term Stress on Decision-Making")).toBe(
      "The effects of long-term stress on decision-making",
    );
    expect(sentenceCase("COVID-19 Vaccination Rates")).toBe(
      "COVID-19 vaccination rates",
    );
    expect(sentenceCase("A Study of O'Reilly Media")).toBe(
      "A study of O'Reilly media",
    );
    expect(sentenceCase("19th Century American Literature")).toBe(
      "19th century american literature",
    );
    expect(sentenceCase("1960s Fashion in Britain")).toBe(
      "1960s fashion in britain",
    );
    expect(sentenceCase("21st-Century Skills")).toBe("21st-century skills");
    expect(sentenceCase("Innocence: 1870s New York")).toBe(
      "Innocence: 1870s new york",
    );
    expect(sentenceCase("To Kill A Mockingbird")).toBe("To kill a mockingbird");
    expect(sentenceCase("Why I'm No Longer Talking to White People about Race")).toBe(
      "Why I'm no longer talking to white people about race",
    );
    expect(sentenceCase("Why I’m No Longer Talking")).toBe("Why I’m no longer talking");
    expect(sentenceCase("mRNA Vaccines: A Review")).toBe("mRNA vaccines: A review");
    expect(sentenceCase("iPhone Users and Privacy")).toBe("iPhone users and privacy");
    expect(sentenceCase("Self-Efficacy in Decision-Making")).toBe(
      "Self-efficacy in decision-making",
    );
    expect(sentenceCase("Long-Term Decision-Making")).toBe(
      "Long-term decision-making",
    );
    expect(sentenceCase("Theory of Self-Determination")).toBe(
      "Theory of self-determination",
    );
    expect(sentenceCase("3D Printing in Medicine")).toBe("3D printing in medicine");
    expect(sentenceCase("Vitamin A Deficiency in Children")).toBe(
      "Vitamin A deficiency in children",
    );
    expect(sentenceCase("Decision-Making in the 1990s")).toBe(
      "Decision-making in the 1990s",
    );
    expect(sentenceCase("Decision-Making and COVID-19")).toBe(
      "Decision-making and COVID-19",
    );
    expect(sentenceCase("Self-Efficacy")).toBe("Self-efficacy");
    expect(sentenceCase("The Meaning of “I’m Fine” in Conversation")).toBe(
      "The meaning of “I’m fine” in conversation",
    );
    expect(sentenceCase("Roe v. Wade")).toBe("Roe v. Wade");
    expect(sentenceCase("Mrs. Dalloway")).toBe("Mrs. Dalloway");
    expect(sentenceCase("Dr. Strangelove and the Bomb")).toBe(
      "Dr. Strangelove and the bomb",
    );
    expect(sentenceCase("Mr. Smith Goes to Washington")).toBe(
      "Mr. Smith goes to washington",
    );
    expect(sentenceCase("St. Louis: A History")).toBe("St. Louis: A history");
    expect(sentenceCase("Dr. Jekyll and Mr. Hyde")).toBe("Dr. Jekyll and Mr. Hyde");
    expect(sentenceCase("The Strange Case of Dr. Jekyll and Mr. Hyde")).toBe(
      "The strange case of Dr. Jekyll and Mr. Hyde",
    );
    expect(sentenceCase("Reading Mrs. Dalloway")).toBe("Reading Mrs. Dalloway");
    expect(sentenceCase("A History of St. Louis")).toBe("A history of St. Louis");
    expect(sentenceCase("Mr. and Mrs. Smith")).toBe("Mr. and Mrs. Smith");
    expect(sentenceCase("Virginia Woolf's “Mrs. Dalloway”")).toBe(
      "Virginia woolf's “Mrs. Dalloway”",
    );
    expect(sentenceCase("Henry V and the conquest of France")).toBe(
      "Henry V and the conquest of France",
    );
  });
  it("does not treat an abbreviation period as a sentence break", () => {
    expect(sentenceCase("The U.S. economy in decline")).toBe(
      "The U.S. economy in decline",
    );
    expect(sentenceCase("U.S. foreign policy since 1945")).toBe(
      "U.S. foreign policy since 1945",
    );
  });
  it("keeps capitals the user already typed in a sentence-case title", () => {
    expect(sentenceCase("The great Gatsby")).toBe("The great Gatsby");
    expect(sentenceCase("Memory in Alzheimer's patients in Italy")).toBe(
      "Memory in Alzheimer's patients in Italy",
    );
    expect(sentenceCase("Shakespeare wrote about the French Revolution")).toBe(
      "Shakespeare wrote about the French Revolution",
    );
    expect(sentenceCase("History of U.S. foreign policy")).toBe(
      "History of U.S. foreign policy",
    );
  });
  it("preserves a multi-capital proper noun (interior capital present)", () => {
    expect(sentenceCase("a study of McKinsey methods")).toBe(
      "A study of McKinsey methods",
    );
  });
  it("capitalizes the first letter of non-ASCII sentence-case titles", () => {
    expect(sentenceCase("école des femmes")).toBe("École des femmes");
    expect(sentenceCase("über die Grundlagen")).toBe("Über die Grundlagen");
  });
});

describe("initials", () => {
  it("reduces given names to initials", () => {
    expect(initials({ family: "X", given: "Gabriel José" })).toBe("G. J.");
  });
  it("keeps hyphens", () => {
    expect(initials({ family: "X", given: "Jean-Paul" })).toBe("J.-P.");
  });
  it("keeps unspaced initials", () => {
    expect(initials({ family: "Tolkien", given: "J.R.R." })).toBe("J. R. R.");
  });
  it("returns empty for no given name", () => {
    expect(initials({ family: "X" })).toBe("");
  });
});

describe("date parsing & formatting", () => {
  it("parses full and partial ISO dates", () => {
    expect(parseISODate("2021-03-05")).toEqual({ year: "2021", month: 3, day: 5 });
    expect(parseISODate("2021-03")).toEqual({ year: "2021", month: 3, day: undefined });
    expect(parseISODate("2021")).toEqual({ year: "2021", month: undefined, day: undefined });
    expect(parseISODate("garbage")).toBeUndefined();
    expect(parseISODate(undefined)).toBeUndefined();
  });
  it("rejects impossible month/day but keeps the year", () => {
    expect(parseISODate("2021-13-05")).toEqual({ year: "2021" });
    expect(parseISODate("2021-03-77")).toEqual({ year: "2021", month: 3 });
  });
  it("formats MLA day-month-year", () => {
    expect(formatDateMLA("2021-03-05")).toBe("5 Mar. 2021");
    expect(formatDateMLA("2021-05-01")).toBe("1 May 2021");
    expect(formatDateMLA("2021-09-01")).toBe("1 Sept. 2021");
  });
  it("formats APA year-comma-month-day", () => {
    expect(formatDateAPA("2021-03-05")).toBe("2021, March 5");
    expect(formatDateAPA("2021-03")).toBe("2021, March");
  });
  it("formats Chicago month-day-year", () => {
    expect(formatDateChicago("2021-03-05")).toBe("March 5, 2021");
  });
});

describe("source helpers", () => {
  it("isCitable() requires a title", () => {
    expect(isCitable(base({ title: "Yes" }))).toBe(true);
    expect(isCitable(base({ title: "" }))).toBe(false);
  });
  it("effectiveYear() prefers explicit year, then publishedDate", () => {
    expect(effectiveYear(base({ year: "2020" }))).toBe("2020");
    expect(effectiveYear(base({ year: "", publishedDate: "2019-06-01" }))).toBe("2019");
    expect(effectiveYear(base({ year: "" }))).toBeUndefined();
  });
});

describe("validateSource", () => {
  it("flags missing title", () => {
    const issues = validateSource(base({ title: "" }));
    expect(issues.some((i) => i.field === "title")).toBe(true);
  });
  it("warns when there is no author or organization", () => {
    const issues = validateSource(base({ authors: [] }));
    expect(issues.some((i) => i.field === "author")).toBe(true);
  });
  it("does not warn about author when an organization is present", () => {
    const issues = validateSource(base({ authors: [], organization: "WHO" }));
    expect(issues.some((i) => i.field === "author")).toBe(false);
  });
  it("flags an author with a first name but no last name", () => {
    const issues = validateSource(base({ authors: [{ family: "", given: "Jane" }] }));
    expect(issues.some((i) => i.field === "author")).toBe(true);
  });
  it("recommends a journal name for journal articles", () => {
    const issues = validateSource(base({ type: "journal", container: "" }));
    expect(issues.some((i) => i.field === "container")).toBe(true);
  });
  it("recommends a URL for websites", () => {
    const issues = validateSource(base({ type: "website", url: "" }));
    expect(issues.some((i) => i.field === "url")).toBe(true);
  });
});

describe("page ranges", () => {
  it("converts every hyphenated range in a list to an en dash", () => {
    expect(pageRangeEnDash("12-18, 22-25")).toBe("12–18, 22–25");
    expect(pageRangeEnDash("4-5")).toBe("4–5");
    expect(pageRangeEnDash("A1-A3")).toBe("A1–A3");
    expect(pageRangeEnDash("e12-e15")).toBe("e12–e15");
    expect(pageRangeEnDash("xii-xv")).toBe("xii–xv");
  });
});

describe("DOI normalization", () => {
  it("strips resolver prefixes with or without a scheme", () => {
    expect(normalizeDoi("https://doi.org/10.1000/xyz")).toBe("10.1000/xyz");
    expect(normalizeDoi("https://www.doi.org/10.1000/xyz")).toBe("10.1000/xyz");
    expect(normalizeDoi("doi.org/10.1000/xyz")).toBe("10.1000/xyz");
    expect(normalizeDoi("doi: 10.1000/xyz")).toBe("10.1000/xyz");
    expect(normalizeDoi("doi:https://doi.org/10.1/x")).toBe("10.1/x");
    expect(urlLooksLikeDoi("doi.org/10.1000/xyz")).toBe(true);
  });
});

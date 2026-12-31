export type InfertilityGene = { symbol: string; category: string; phenotype: string; inheritance: string; note: string; evidenceLevel?: string };

export const INFERTILITY_GENES: InfertilityGene[] = [
  {
    "symbol": "CFTR",
    "category": "Obstructive / ductal",
    "phenotype": "Congenital bilateral absence of the vas deferens (CBAVD)",
    "inheritance": "Autosomal recessive",
    "note": "Evaluate in the context of CFTR-related disorder; partner testing and genetic counselling are important."
  },
  {
    "symbol": "ADGRG2",
    "category": "Obstructive / ductal",
    "phenotype": "X-linked congenital absence of the vas deferens",
    "inheritance": "X-linked",
    "note": "Associated with isolated congenital absence of the vas deferens."
  },
  {
    "symbol": "SLC9A3",
    "category": "Obstructive / ductal",
    "phenotype": "CFTR-negative congenital absence of the vas deferens (reported)",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Evidence and penetrance are less established; interpret cautiously."
  },
  {
    "symbol": "USP9Y",
    "category": "Y chromosome / AZF",
    "phenotype": "Spermatogenic failure; AZFa-region deletions",
    "inheritance": "Y-linked",
    "note": "Interpret with the complete Y-chromosome microdeletion pattern; isolated-gene findings are uncommon."
  },
  {
    "symbol": "DDX3Y",
    "category": "Y chromosome / AZF",
    "phenotype": "Spermatogenic failure; AZFa-region deletions",
    "inheritance": "Y-linked",
    "note": "AZFa deletions have major implications for sperm retrieval prognosis."
  },
  {
    "symbol": "RBMY1",
    "category": "Y chromosome / AZF",
    "phenotype": "Spermatogenic failure; AZFb-region deletions",
    "inheritance": "Y-linked",
    "note": "Usually assessed as part of Y-chromosome microdeletion testing."
  },
  {
    "symbol": "DAZ1",
    "category": "Y chromosome / AZF",
    "phenotype": "Spermatogenic failure; AZFc-region deletions",
    "inheritance": "Y-linked",
    "note": "AZFc deletion is associated with a variable spectrum, from oligozoospermia to azoospermia."
  },
  {
    "symbol": "DAZ2",
    "category": "Y chromosome / AZF",
    "phenotype": "Spermatogenic failure; AZFc-region deletions",
    "inheritance": "Y-linked",
    "note": "DAZ copy-number and deletion findings require specialised interpretation."
  },
  {
    "symbol": "TEX11",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / meiotic arrest",
    "inheritance": "X-linked",
    "note": "A recognised cause of meiotic arrest in a subset of affected men."
  },
  {
    "symbol": "NR5A1",
    "category": "Gonadal development",
    "phenotype": "46,XY differences of sex development and variable spermatogenic impairment",
    "inheritance": "Autosomal dominant (often de novo)",
    "note": "Phenotype ranges widely; assess endocrine and developmental context."
  },
  {
    "symbol": "DMRT1",
    "category": "Gonadal development",
    "phenotype": "Testicular development disorders and spermatogenic failure",
    "inheritance": "Variable; dosage-sensitive",
    "note": "Copy-number and sequence variants have been reported; clinical interpretation is phenotype-dependent."
  },
  {
    "symbol": "SYCP3",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Meiotic arrest / non-obstructive azoospermia (reported)",
    "inheritance": "Autosomal dominant or recessive (variant-dependent)",
    "note": "Evidence is variant- and family-dependent; avoid treating every variant as causal."
  },
  {
    "symbol": "M1AP",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Associated with meiotic-stage spermatogenic failure."
  },
  {
    "symbol": "STAG3",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Gonadal failure; spermatogenic impairment",
    "inheritance": "Autosomal recessive",
    "note": "Meiosis-related gene; reported phenotypes include gonadal failure."
  },
  {
    "symbol": "MEI1",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / meiotic arrest",
    "inheritance": "Autosomal recessive",
    "note": "Meiosis-associated gene with reported human infertility variants."
  },
  {
    "symbol": "CATSPER1",
    "category": "Sperm function / motility",
    "phenotype": "Male infertility due to impaired sperm motility and hyperactivation",
    "inheritance": "Autosomal recessive",
    "note": "A sperm-specific calcium-channel component."
  },
  {
    "symbol": "CATSPER2",
    "category": "Sperm function / motility",
    "phenotype": "Sperm motility disorder; may occur with contiguous-gene deletion",
    "inheritance": "Autosomal recessive",
    "note": "Deletions involving CATSPER2 and STRC can cause deafness-infertility syndrome."
  },
  {
    "symbol": "DNAH1",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Associated with severe flagellar structural and motility defects."
  },
  {
    "symbol": "CFAP43",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella",
    "inheritance": "Autosomal recessive",
    "note": "Flagellar assembly/function gene; phenotype and evidence should be reviewed per variant."
  },
  {
    "symbol": "CFAP44",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella",
    "inheritance": "Autosomal recessive",
    "note": "Associated with sperm flagellar defects."
  },
  {
    "symbol": "SPEF2",
    "category": "Sperm flagellum / motility",
    "phenotype": "Sperm flagellar abnormalities and impaired motility",
    "inheritance": "Autosomal recessive",
    "note": "Also relevant to motile-cilia biology; phenotype-specific interpretation is needed."
  },
  {
    "symbol": "DPY19L2",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Globozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "A major known genetic cause of complete globozoospermia."
  },
  {
    "symbol": "SPATA16",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Globozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Reported in families with globozoospermia; confirm variant-level evidence."
  },
  {
    "symbol": "PICK1",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Globozoospermia (reported)",
    "inheritance": "Autosomal recessive",
    "note": "Rare reported cause; evidence should be assessed at variant and family level."
  },
  {
    "symbol": "PLCZ1",
    "category": "Fertilisation / oocyte activation",
    "phenotype": "Failure of oocyte activation / fertilisation after ICSI",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Relevant to selected cases of fertilisation failure; not a general screening gene."
  },
  {
    "symbol": "AR",
    "category": "Androgen action",
    "phenotype": "Androgen insensitivity and variable spermatogenic impairment",
    "inheritance": "X-linked",
    "note": "Interpret with endocrine profile, genital phenotype and receptor functional evidence."
  },
  {
    "symbol": "HSD17B3",
    "category": "Steroidogenesis",
    "phenotype": "46,XY differences of sex development; possible fertility consequences",
    "inheritance": "Autosomal recessive",
    "note": "Testosterone biosynthesis disorder; not a common isolated adult male-infertility gene."
  },
  {
    "symbol": "SRD5A2",
    "category": "Steroidogenesis",
    "phenotype": "46,XY differences of sex development; possible fertility consequences",
    "inheritance": "Autosomal recessive",
    "note": "Dihydrotestosterone synthesis disorder; phenotype-dependent reproductive implications."
  },
  {
    "symbol": "FSHR",
    "category": "Endocrine / gonadotropin signalling",
    "phenotype": "Variable spermatogenic dysfunction",
    "inheritance": "Autosomal recessive (classically)",
    "note": "Consider with FSH and testicular phenotype; not all variants are pathogenic."
  },
  {
    "symbol": "LHCGR",
    "category": "Endocrine / gonadotropin signalling",
    "phenotype": "Leydig-cell dysfunction and 46,XY differences of sex development",
    "inheritance": "Autosomal recessive",
    "note": "Hormonal and developmental phenotype guides interpretation."
  },
  {
    "symbol": "GNRHR",
    "category": "Endocrine / gonadotropin signalling",
    "phenotype": "Congenital hypogonadotropic hypogonadism",
    "inheritance": "Autosomal recessive (common pattern)",
    "note": "Potentially treatable endocrine cause; assess the full hypogonadotropic hypogonadism phenotype."
  },
  {
    "symbol": "TEX14",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia associated with failed germ-cell development",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Meiotic / germ-cell gene; evaluate the strength of variant-level evidence and phenotype match."
  },
  {
    "symbol": "KLHL10",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Severe oligozoospermia or azoospermia in reported families",
    "inheritance": "Autosomal dominant or recessive reports; variant-dependent",
    "note": "Rare reported associations; clinical validity should be checked for each variant."
  },
  {
    "symbol": "SUN5",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome",
    "inheritance": "Autosomal recessive",
    "note": "A recognised cause of severe sperm head-tail attachment defects."
  },
  {
    "symbol": "SPATA6",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome / sperm head-tail junction defects",
    "inheritance": "Autosomal recessive",
    "note": "Associated with sperm head-tail coupling apparatus abnormalities."
  },
  {
    "symbol": "DZIP1",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome in reported families",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Rare reported cause; interpret with phenotype and segregation."
  },
  {
    "symbol": "TDRD9",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia in reported cases",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Evidence is evolving; confirm current gene–disease validity before clinical use."
  },
  {
    "symbol": "DNAH17",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella",
    "inheritance": "Autosomal recessive",
    "note": "Associated with flagellar structural defects and impaired sperm motility."
  },
  {
    "symbol": "CFAP69",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Review current evidence and variant classification for the specific phenotype."
  },
  {
    "symbol": "WDR66",
    "category": "Sperm flagellum / motility",
    "phenotype": "Sperm flagellar dysfunction and asthenozoospermia",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Emerging gene–phenotype evidence; do not infer pathogenicity from a rare variant alone."
  },
  {
    "symbol": "QRICH2",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Teratozoospermia and sperm flagellar abnormalities",
    "inheritance": "Autosomal recessive",
    "note": "Reported in men with severe sperm morphology and motility defects."
  },
  {
    "symbol": "AKAP4",
    "category": "Sperm flagellum / motility",
    "phenotype": "Sperm fibrous-sheath defects and impaired motility",
    "inheritance": "X-linked (reported)",
    "note": "Candidate / emerging clinical evidence; assess inheritance and variant-specific support."
  },
  {
    "symbol": "SEPTIN12",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Abnormal sperm morphology and impaired fertility",
    "inheritance": "Autosomal dominant or recessive reports; uncertain",
    "note": "Evidence is variable; treat as a research association unless supported by current clinical curation."
  },
  {
    "symbol": "SHOC1",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia; meiotic recombination defect",
    "inheritance": "Autosomal recessive",
    "note": "Moderate gene–disease evidence reported in recent systematic assessment; confirm current curation."
  },
  {
    "symbol": "SLC26A8",
    "category": "Sperm function / motility",
    "phenotype": "Asthenoteratozoospermia and sperm functional defects",
    "inheritance": "Autosomal dominant (reported)",
    "note": "Reported in recent systematic review; assess variant-level and family evidence."
  },
  {
    "symbol": "SPATA22",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / meiotic arrest",
    "inheritance": "Autosomal recessive",
    "note": "Meiosis-associated gene with moderate evidence in recent systematic assessment."
  },
  {
    "symbol": "TERB1",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia; meiotic telomere function",
    "inheritance": "Autosomal recessive",
    "note": "Reported gene–disease relationship; interpret with phenotype and segregation."
  },
  {
    "symbol": "TKTL1",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / spermatogenic failure",
    "inheritance": "X-linked",
    "note": "Recent systematic assessment reports moderate evidence; verify current clinical validity."
  },
  {
    "symbol": "TTC12",
    "category": "Sperm flagellum / motility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Motile-cilia disorder gene; infertility association is syndromic and phenotype-dependent."
  },
  {
    "symbol": "CEP112",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm head-tail junction defects; evaluate the evidence for each variant."
  },
  {
    "symbol": "BRDT",
    "category": "Sperm morphology / head development",
    "phenotype": "Abnormal sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm head abnormalities; clinical evidence should be checked."
  },
  {
    "symbol": "DNAH6",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm-tail defects; distinguish reproductive findings from ciliary phenotypes."
  },
  {
    "symbol": "PMFBP1",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome",
    "inheritance": "Autosomal recessive",
    "note": "Associated with head-tail coupling apparatus defects."
  },
  {
    "symbol": "TSGA10",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome / sperm head-tail defects",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm head-tail attachment abnormalities."
  },
  {
    "symbol": "SPATA20",
    "category": "Sperm morphology / head-tail attachment",
    "phenotype": "Acephalic spermatozoa syndrome",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm head-tail defects; confirm current evidence."
  },
  {
    "symbol": "AURKC",
    "category": "Sperm morphology / head development",
    "phenotype": "Macrozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Established phenotype association; evaluate ploidy and sperm morphology context."
  },
  {
    "symbol": "WDR12",
    "category": "Sperm morphology / head development",
    "phenotype": "Tapered sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported morphology association; variant-level evidence remains important."
  },
  {
    "symbol": "RNF220",
    "category": "Sperm morphology / head development",
    "phenotype": "Small sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm-head phenotype literature; treat according to evidence strength."
  },
  {
    "symbol": "ADCY10",
    "category": "Sperm function / motility",
    "phenotype": "Sperm motility defects and small sperm head in reported cases",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported reproductive phenotypes; distinguish biallelic disease variants from common polymorphisms."
  },
  {
    "symbol": "AMZ2",
    "category": "Sperm morphology / head development",
    "phenotype": "Vacuolated sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Emerging phenotype association reported in morphology-focused review."
  },
  {
    "symbol": "CC2D1B",
    "category": "Sperm morphology / head development",
    "phenotype": "Pyriform sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm-head morphology studies; evidence requires variant-level review."
  },
  {
    "symbol": "KIAA1210",
    "category": "Sperm morphology / head development",
    "phenotype": "Pyriform sperm head and acrosomal abnormalities",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm-head morphology literature."
  },
  {
    "symbol": "SEPT14",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Amorphous sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported morphology association; clinical validity should be reviewed."
  },
  {
    "symbol": "ZPBP1",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Abnormal acrosome and sperm-head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Acrosomal protein with reported human infertility associations."
  },
  {
    "symbol": "FBXO43",
    "category": "Sperm morphology / head development",
    "phenotype": "Amorphous sperm head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in morphology-focused studies; interpret as evidence-dependent."
  },
  {
    "symbol": "ZCWPW1",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / meiotic defects",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Meiosis-associated gene reported in human infertility cohorts."
  },
  {
    "symbol": "KATNAL2",
    "category": "Sperm morphology / head development",
    "phenotype": "Abnormal sperm-head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm morphology literature; confirm current gene–disease validity."
  },
  {
    "symbol": "PNLDC1",
    "category": "Spermatogenesis / piRNA pathway",
    "phenotype": "Spermatogenic failure and abnormal sperm morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "piRNA pathway gene with reported human infertility associations."
  },
  {
    "symbol": "CCIN",
    "category": "Sperm morphology / head development",
    "phenotype": "Amorphous sperm-head morphology",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in morphology-focused literature; variant-level evidence required."
  },
  {
    "symbol": "SEPT12",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Abnormal sperm morphology and acrosome formation",
    "inheritance": "Autosomal dominant (reported)",
    "note": "Reported human infertility association; evaluate inheritance and segregation."
  },
  {
    "symbol": "RBMX",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Acrosomal and sperm-head abnormalities",
    "inheritance": "X-linked (reported)",
    "note": "Reported in sperm morphology studies; clinical validity requires review."
  },
  {
    "symbol": "ACTL7A",
    "category": "Sperm morphology / acrosome",
    "phenotype": "Acrosome and sperm-head abnormalities; fertilisation failure",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in human fertilisation and sperm morphology phenotypes."
  },
  {
    "symbol": "DNAH2",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive (reported)",
    "note": "Reported in sperm-tail defect cohorts; assess phenotype-specific evidence."
  },
  {
    "symbol": "ATG4D",
    "category": "Spermatogenesis / autophagy",
    "phenotype": "Non-obstructive azoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Reported in the 2025 systematic evidence assessment; interpret with phenotype and variant-level evidence.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "CCDC151",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Ciliary dysfunction can impair sperm flagellar motility; the 2025 review classified the PCD association as definitive.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "CCDC34",
    "category": "Sperm function / motility",
    "phenotype": "Oligoasthenoteratozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Reported as a moderate-evidence gene–disease relationship in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "CFAP58",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Flagellar gene with moderate evidence in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "CFAP61",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Flagellar gene with moderate evidence in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "DNAAF1",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with sperm motility impairment",
    "inheritance": "Autosomal recessive",
    "note": "Definitive PCD association; male reproductive findings depend on ciliary/flagellar involvement.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "DNAH10",
    "category": "Sperm flagellum / motility",
    "phenotype": "Asthenoteratozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Strong evidence in the 2025 systematic assessment; assess the specific variant and phenotype.",
    "evidenceLevel": "Strong"
  },
  {
    "symbol": "DNAH11",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Definitive PCD association; male infertility may result from impaired motile-cilia/flagellar function.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "DNAH7",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Moderate evidence in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "DNAH8",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Definitive evidence classification in the 2025 systematic assessment.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "DNHD1",
    "category": "Sperm flagellum / motility",
    "phenotype": "Multiple morphological abnormalities of the sperm flagella (MMAF)",
    "inheritance": "Autosomal recessive",
    "note": "Moderate evidence in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "DRC3",
    "category": "Sperm flagellum / motility",
    "phenotype": "Asthenozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Moderate evidence reported in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "GCNA",
    "category": "Spermatogenesis / genome integrity",
    "phenotype": "Non-obstructive azoospermia / spermatogenic failure",
    "inheritance": "X-linked",
    "note": "Moderate evidence in the 2025 systematic assessment; interpret in the context of sex-chromosome biology.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "IFT140",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Ciliopathy with oligoasthenoteratozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Definitive ciliary-disease association; reproductive phenotype is syndromic and variable.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "IGSF1",
    "category": "Endocrine / pituitary signalling",
    "phenotype": "Pituitary dysfunction with possible reproductive and gonadal effects",
    "inheritance": "X-linked",
    "note": "Moderate evidence reported in the 2025 systematic assessment; correlate with endocrine phenotype.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "LRRC23",
    "category": "Sperm flagellum / motility",
    "phenotype": "Asthenozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "Moderate evidence reported in the 2025 systematic assessment.",
    "evidenceLevel": "Moderate"
  },
  {
    "symbol": "MSH5",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia / meiotic arrest",
    "inheritance": "Autosomal recessive",
    "note": "Strong evidence in the 2025 systematic assessment; DNA-repair and meiotic phenotype should be considered.",
    "evidenceLevel": "Strong"
  },
  {
    "symbol": "RSPH4A",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Definitive PCD association; sperm motility impairment may accompany the ciliary phenotype.",
    "evidenceLevel": "Definitive"
  },
  {
    "symbol": "CCDC39",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD gene; consider male infertility in the context of impaired motile-cilia function.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "CCDC40",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD gene; reproductive phenotype is syndromic and variable.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "CDC14A",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Reported PCD-associated gene; evaluate respiratory/ciliary findings alongside fertility phenotype.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAAF2",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established dynein-arm assembly gene in PCD; male reproductive effects are phenotype-dependent.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAAF4",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD-associated dynein-arm assembly gene; assess the syndromic phenotype.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAAF6",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Reported PCD-associated gene; possible sperm flagellar involvement requires phenotype correlation.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAH5",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD gene; male infertility may occur with impaired motile-cilia function.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAI1",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD gene; reproductive implications are variable and phenotype-dependent.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "HYDIN",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "PCD-associated gene; consider sperm motility and respiratory/ciliary phenotype together.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "LRRC6",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Established PCD-associated gene; possible male infertility is linked to motile-cilia dysfunction.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "MNS1",
    "category": "Sperm flagellum / motility",
    "phenotype": "Sperm flagellar dysfunction and male infertility",
    "inheritance": "Autosomal recessive",
    "note": "Included among genes with robust PCD/flagellar evidence in the 2025 review; variant-specific human evidence remains important.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "RSPH3",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "PCD-associated radial-spoke gene; reproductive effects depend on ciliary/flagellar phenotype.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "ARL2BP",
    "category": "Motile cilia / syndromic infertility",
    "phenotype": "Primary ciliary dyskinesia with possible male infertility",
    "inheritance": "Autosomal recessive",
    "note": "PCD-associated gene included in the 2025 systematic review; assess respiratory and reproductive findings together.",
    "evidenceLevel": "Strong/definitive PCD"
  },
  {
    "symbol": "DNAH12",
    "category": "Spermatogenesis / flagellar function",
    "phenotype": "Spermatogenic failure with short or abnormal sperm flagella",
    "inheritance": "Autosomal recessive",
    "note": "ClinGen Reproductive/Motile Ciliopathy curation classifies the relationship with spermatogenic failure as definitive (2025).",
    "evidenceLevel": "Definitive (ClinGen)"
  },
  {
    "symbol": "TEX15",
    "category": "Spermatogenesis / meiosis",
    "phenotype": "Non-obstructive azoospermia, cryptozoospermia or severe oligozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "ClinGen Reproductive and Infertility curation classifies the relationship with spermatogenic failure as definitive (2026).",
    "evidenceLevel": "Definitive (ClinGen)"
  },
  {
    "symbol": "ZMYND15",
    "category": "Spermatogenesis / transcriptional regulation",
    "phenotype": "Spermatogenic failure, including azoospermia and severe oligozoospermia",
    "inheritance": "Autosomal recessive",
    "note": "ClinGen Reproductive and Infertility curation classifies the relationship with spermatogenic failure as definitive (2026).",
    "evidenceLevel": "Definitive (ClinGen)"
  }
];

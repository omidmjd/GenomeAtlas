"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, Dna, ExternalLink, Search, ShieldCheck } from "lucide-react";

type Gene = { symbol: string; role: string; context: "Germline" | "Somatic" | "Both" | "Predisposition" };
type GeneGroup = { title: string; note: string; genes: Gene[] };
type Cancer = { id: string; name: string; subtitle: string; histologies: string[]; groups: GeneGroup[] };

const cancers: Cancer[] = [
  {
    id: "kidney", name: "Kidney cancer", subtitle: "Renal cell carcinoma (RCC) and hereditary renal tumour syndromes",
    histologies: ["Clear-cell RCC", "Papillary RCC", "Chromophobe RCC", "Collecting-duct / medullary and other rare renal tumours"],
    groups: [
      { title: "Clear-cell RCC and chromosome 3p", note: "Core tumour-suppressor events in clear-cell renal cell carcinoma; tumour findings are not automatically inherited.", genes: [
        {symbol:"VHL",role:"Hypoxia signalling; canonical clear-cell RCC driver",context:"Both"},{symbol:"PBRM1",role:"SWI/SNF chromatin remodelling",context:"Somatic"},{symbol:"BAP1",role:"Chromatin regulation; adverse-risk subset",context:"Both"},{symbol:"SETD2",role:"Histone methylation and genome integrity",context:"Somatic"},{symbol:"KDM5C",role:"Histone demethylation",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor pathway; selected advanced tumours",context:"Somatic"},{symbol:"MTOR",role:"mTOR pathway activation",context:"Somatic"}
      ]},
      { title: "Papillary, chromophobe and metabolic RCC", note: "Associations vary by histological subtype; interpret in the context of pathology.", genes: [
        {symbol:"MET",role:"Type 1 papillary RCC; receptor tyrosine kinase",context:"Both"},{symbol:"FH",role:"Fumarate hydratase; hereditary leiomyomatosis and RCC",context:"Predisposition"},{symbol:"FLCN",role:"Birt–Hogg–Dubé syndrome and hybrid oncocytic/chromophobe tumours",context:"Predisposition"},{symbol:"TSC1",role:"mTOR pathway; tuberous sclerosis-associated lesions",context:"Both"},{symbol:"TSC2",role:"mTOR pathway; tuberous sclerosis-associated lesions",context:"Both"},{symbol:"SDHA",role:"Succinate dehydrogenase; SDH-deficient RCC",context:"Predisposition"},{symbol:"SDHB",role:"Succinate dehydrogenase; SDH-deficient RCC",context:"Predisposition"},{symbol:"SDHC",role:"Succinate dehydrogenase; SDH-deficient RCC",context:"Predisposition"},{symbol:"SDHD",role:"Succinate dehydrogenase; SDH-deficient RCC",context:"Predisposition"},{symbol:"MITF",role:"Selected hereditary RCC risk allele context",context:"Predisposition"}
      ]},
      { title: "Additional hereditary renal cancer genes", note: "Consider genetic counselling/testing based on age, bilateral/multifocal disease, histology and family history.", genes: [
        {symbol:"BAP1",role:"BAP1 tumour predisposition syndrome",context:"Predisposition"},{symbol:"PTEN",role:"PTEN hamartoma tumour syndrome",context:"Predisposition"},{symbol:"VHL",role:"Von Hippel–Lindau disease",context:"Predisposition"},{symbol:"CDC73",role:"Hyperparathyroidism-jaw tumour syndrome; rare renal lesions",context:"Predisposition"},{symbol:"CHEK2",role:"Reported susceptibility context; evidence depends on variant and study",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "bladder", name: "Bladder cancer", subtitle: "Urothelial carcinoma: non-muscle-invasive, muscle-invasive and advanced disease",
    histologies: ["Non-muscle-invasive urothelial carcinoma (NMIBC)", "Muscle-invasive urothelial carcinoma (MIBC)", "Variant histology and rare non-urothelial tumours"],
    groups: [
      { title: "Common urothelial tumour alterations", note: "Frequent somatic alterations; presence alone does not establish inherited risk.", genes: [
        {symbol:"TERT",role:"Promoter alterations and telomerase activation",context:"Somatic"},{symbol:"FGFR3",role:"Receptor tyrosine kinase; enriched in papillary NMIBC",context:"Somatic"},{symbol:"TP53",role:"Cell-cycle checkpoint; common in invasive disease",context:"Somatic"},{symbol:"RB1",role:"Cell-cycle regulation",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"ERBB2",role:"HER2 signalling; subset of urothelial tumours",context:"Somatic"},{symbol:"HRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"NRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"KMT2D",role:"Chromatin modification",context:"Somatic"},{symbol:"KDM6A",role:"Chromatin regulation",context:"Somatic"},{symbol:"ARID1A",role:"SWI/SNF chromatin remodelling",context:"Somatic"}
      ]},
      { title: "DNA repair, chromatin and tumour suppression", note: "Alterations may inform research and molecular classification; clinical use is context- and guideline-dependent.", genes: [
        {symbol:"ERCC2",role:"Nucleotide-excision repair; mutational signature association",context:"Somatic"},{symbol:"ATM",role:"DNA-damage response",context:"Both"},{symbol:"BRCA1",role:"Homologous recombination repair",context:"Both"},{symbol:"BRCA2",role:"Homologous recombination repair",context:"Both"},{symbol:"FANCC",role:"Fanconi anaemia pathway",context:"Both"},{symbol:"RB1",role:"Retinoblastoma/cell-cycle pathway",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle control",context:"Somatic"},{symbol:"STAG2",role:"Cohesin complex and chromosome segregation",context:"Somatic"},{symbol:"EP300",role:"Transcriptional and chromatin regulation",context:"Somatic"},{symbol:"CREBBP",role:"Transcriptional and chromatin regulation",context:"Somatic"}
      ]},
      { title: "Hereditary predisposition and mismatch repair", note: "Lynch syndrome is an established inherited predisposition to upper-tract urothelial cancer and can also be relevant in bladder cancer assessment.", genes: [
        {symbol:"MSH2",role:"Mismatch repair; Lynch syndrome",context:"Predisposition"},{symbol:"MSH6",role:"Mismatch repair; Lynch syndrome",context:"Predisposition"},{symbol:"MLH1",role:"Mismatch repair; Lynch syndrome",context:"Predisposition"},{symbol:"PMS2",role:"Mismatch repair; Lynch syndrome",context:"Predisposition"},{symbol:"EPCAM",role:"3′ deletions can silence MSH2; Lynch syndrome",context:"Predisposition"},{symbol:"BRCA2",role:"Hereditary DNA-repair predisposition; assess evidence per context",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "prostate", name: "Prostate cancer", subtitle: "Localized, metastatic hormone-sensitive and castration-resistant prostate cancer",
    histologies: ["Acinar adenocarcinoma", "Ductal and other uncommon variants", "Neuroendocrine / small-cell transformation"],
    groups: [
      { title: "Hereditary susceptibility and homologous recombination repair", note: "Germline pathogenic variants have implications for inherited risk and family counselling; somatic findings are separate.", genes: [
        {symbol:"BRCA2",role:"Homologous recombination; established inherited and tumour biomarker",context:"Both"},{symbol:"BRCA1",role:"Homologous recombination repair",context:"Both"},{symbol:"ATM",role:"DNA-damage signalling",context:"Both"},{symbol:"PALB2",role:"BRCA complex partner",context:"Both"},{symbol:"CHEK2",role:"DNA-damage checkpoint; susceptibility evidence varies",context:"Both"},{symbol:"CDK12",role:"Transcription and DNA-repair regulation; biallelic loss in a subset",context:"Somatic"},{symbol:"RAD51C",role:"Homologous recombination repair",context:"Both"},{symbol:"RAD51D",role:"Homologous recombination repair",context:"Both"},{symbol:"FANCA",role:"Fanconi anaemia / DNA-repair pathway",context:"Both"}
      ]},
      { title: "Prostate lineage, androgen signalling and tumour suppressors", note: "Somatic drivers and lineage markers; they are not interchangeable with germline susceptibility genes.", genes: [
        {symbol:"AR",role:"Androgen receptor signalling and treatment resistance",context:"Somatic"},{symbol:"TMPRSS2",role:"Common fusion partner in ETS-rearranged prostate cancer",context:"Somatic"},{symbol:"ERG",role:"ETS-family fusion oncogene",context:"Somatic"},{symbol:"SPOP",role:"Recurrent prostate cancer driver",context:"Somatic"},{symbol:"FOXA1",role:"Lineage-specific transcription factor",context:"Somatic"},{symbol:"PTEN",role:"PI3K–AKT pathway tumour suppressor",context:"Both"},{symbol:"TP53",role:"Tumour suppressor; progression and lineage plasticity",context:"Somatic"},{symbol:"RB1",role:"Cell-cycle regulation; neuroendocrine transformation",context:"Somatic"},{symbol:"MYC",role:"Oncogenic transcriptional regulator",context:"Somatic"},{symbol:"NKX3-1",role:"Prostate lineage tumour suppressor",context:"Somatic"},{symbol:"CHD1",role:"Chromatin remodelling",context:"Somatic"}
      ]},
      { title: "Mismatch repair, MSI and additional predisposition genes", note: "Assess tumour testing and germline testing using current clinical criteria and validated laboratories.", genes: [
        {symbol:"MLH1",role:"Mismatch repair",context:"Both"},{symbol:"MSH2",role:"Mismatch repair / Lynch syndrome",context:"Both"},{symbol:"MSH6",role:"Mismatch repair / Lynch syndrome",context:"Both"},{symbol:"PMS2",role:"Mismatch repair / Lynch syndrome",context:"Both"},{symbol:"EPCAM",role:"Lynch syndrome-associated MSH2 silencing",context:"Predisposition"},{symbol:"HOXB13",role:"Inherited prostate cancer susceptibility (G84E and other variants)",context:"Predisposition"},{symbol:"RNASEL",role:"Historically studied susceptibility locus; clinical interpretation is variant-specific",context:"Predisposition"},{symbol:"MSMB",role:"Prostate cancer susceptibility locus",context:"Predisposition"},{symbol:"PCAT1",role:"Non-coding locus associated with prostate cancer biology",context:"Somatic"}
      ]}
    ]
  },
  {
    id: "testis", name: "Testicular cancer", subtitle: "Germ-cell tumours, sex-cord stromal tumours and rare testicular malignancies",
    histologies: ["Seminoma", "Non-seminomatous germ-cell tumours (embryonal carcinoma, yolk-sac tumour, choriocarcinoma, teratoma)", "Sex-cord stromal and other rare tumours"],
    groups: [
      { title: "Germ-cell tumour biology and recurrent alterations", note: "Most adult testicular germ-cell tumour biology is not explained by a single inherited high-penetrance gene; 12p gain is a characteristic somatic event.", genes: [
        {symbol:"KIT",role:"KIT signalling; subset of seminomas",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"NRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"BRAF",role:"MAPK pathway; uncommon context",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor alterations in selected subtypes",context:"Somatic"},{symbol:"MDM2",role:"p53 regulation; amplification in selected tumours",context:"Somatic"},{symbol:"CCND2",role:"Cell-cycle regulation; 12p-associated region",context:"Somatic"},{symbol:"NANOG",role:"Pluripotency and germ-cell tumour biology",context:"Somatic"},{symbol:"POU5F1",role:"OCT4; germ-cell lineage marker",context:"Somatic"},{symbol:"SOX17",role:"Seminoma lineage marker",context:"Somatic"},{symbol:"SOX2",role:"Embryonal carcinoma lineage marker",context:"Somatic"},{symbol:"DMRT1",role:"12p region; germ-cell development and tumour biology",context:"Somatic"}
      ]},
      { title: "Susceptibility and germ-cell development", note: "Risk is polygenic and epidemiological; the listed genes/loci have differing levels of association and are not a standalone clinical panel.", genes: [
        {symbol:"KITLG",role:"Well-established GWAS susceptibility locus",context:"Predisposition"},{symbol:"BAK1",role:"Apoptosis-related susceptibility locus",context:"Predisposition"},{symbol:"SPRY4",role:"RAS/MAPK regulation; susceptibility locus",context:"Predisposition"},{symbol:"ATF7IP",role:"Epigenetic regulation; susceptibility locus",context:"Predisposition"},{symbol:"DMRT1",role:"Sex determination and germ-cell development; susceptibility locus",context:"Predisposition"},{symbol:"TERT",role:"Telomere biology; reported susceptibility locus",context:"Predisposition"},{symbol:"PDE11A",role:"Reported susceptibility association",context:"Predisposition"},{symbol:"DAZL",role:"Germ-cell development; biological relevance",context:"Predisposition"},{symbol:"DDX3Y",role:"Y-chromosome germ-cell biology; not a routine tumour driver",context:"Predisposition"}
      ]},
      { title: "Sex-cord stromal and selected rare tumours", note: "These entities are biologically distinct from germ-cell tumours and require histology-specific interpretation.", genes: [
        {symbol:"DICER1",role:"Rare Sertoli–Leydig / sex-cord stromal tumour predisposition context",context:"Predisposition"},{symbol:"FOXL2",role:"Sex-cord stromal tumour biology; variant context differs by site",context:"Somatic"},{symbol:"CTNNB1",role:"WNT/β-catenin pathway in selected stromal tumours",context:"Somatic"},{symbol:"GNAS",role:"Selected rare testicular tumour contexts",context:"Somatic"}
      ]}
    ]
  }
  ,
  {
    id: "upper-tract-urothelial", name: "Upper-tract urothelial carcinoma", subtitle: "Renal pelvis and ureter urothelial carcinoma",
    histologies: ["Renal-pelvis urothelial carcinoma", "Ureteral urothelial carcinoma", "Lynch-syndrome-associated upper-tract disease"],
    groups: [
      { title: "Somatic drivers and actionable molecular context", note: "Alterations overlap with bladder urothelial carcinoma; prevalence and relevance vary by site, stage and histology.", genes: [
        {symbol:"FGFR3",role:"Receptor tyrosine kinase; selected urothelial tumours",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor alteration, more common in invasive biology",context:"Somatic"},{symbol:"RB1",role:"Cell-cycle control",context:"Somatic"},{symbol:"TERT",role:"Promoter alterations and telomerase activation",context:"Somatic"},{symbol:"ERCC2",role:"Nucleotide-excision repair and mutational signature",context:"Somatic"},{symbol:"KDM6A",role:"Chromatin regulation",context:"Somatic"},{symbol:"STAG2",role:"Cohesin complex",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"ERBB2",role:"HER2 pathway in a subset",context:"Somatic"},{symbol:"HRAS",role:"RAS/MAPK signalling",context:"Somatic"}
      ]},
      { title: "Lynch syndrome and inherited predisposition", note: "Upper-tract urothelial carcinoma is a recognised Lynch syndrome-associated malignancy; evaluate germline testing based on personal and family history and current criteria.", genes: [
        {symbol:"MSH2",role:"Mismatch repair; particularly important in Lynch-associated upper-tract disease",context:"Predisposition"},{symbol:"MLH1",role:"Mismatch repair",context:"Predisposition"},{symbol:"MSH6",role:"Mismatch repair",context:"Predisposition"},{symbol:"PMS2",role:"Mismatch repair",context:"Predisposition"},{symbol:"EPCAM",role:"3′ deletions can silence MSH2",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "penile", name: "Penile cancer", subtitle: "Penile squamous-cell carcinoma and HPV-associated disease",
    histologies: ["HPV-associated penile squamous-cell carcinoma", "HPV-independent penile squamous-cell carcinoma", "Basaloid, warty, usual and verrucous subtypes"],
    groups: [
      { title: "Somatic drivers and tumour-suppressor pathways", note: "Molecular findings are heterogeneous and are primarily research or tumour-characterisation biomarkers; do not infer an approved targeted therapy from gene presence alone.", genes: [
        {symbol:"TP53",role:"Tumour-suppressor pathway; often altered in HPV-independent disease",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation; p16 biology is strongly linked to HPV context",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway activation",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation pathway",context:"Somatic"},{symbol:"EGFR",role:"Receptor tyrosine kinase expression/signalling",context:"Somatic"},{symbol:"HRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"FAT1",role:"Cell adhesion and Hippo signalling",context:"Somatic"},{symbol:"CASP8",role:"Apoptosis pathway",context:"Somatic"},{symbol:"FBXW7",role:"Ubiquitin-mediated protein regulation",context:"Somatic"},{symbol:"PTEN",role:"PI3K–AKT pathway tumour suppressor",context:"Somatic"},{symbol:"RB1",role:"Cell-cycle regulation",context:"Somatic"},{symbol:"CCND1",role:"Cyclin D1 cell-cycle driver",context:"Somatic"},{symbol:"TERT",role:"Telomerase activation",context:"Somatic"}
      ]},
      { title: "HPV-related molecular context", note: "Viral oncogene activity and p16 immunohistochemistry are not equivalent to a host-gene pathogenic variant.", genes: [
        {symbol:"CDKN2A",role:"p16INK4a expression as a surrogate marker in HPV-associated tumours",context:"Somatic"},{symbol:"TP53",role:"Often functionally affected by HPV E6 in HPV-associated disease",context:"Somatic"}
      ]}
    ]
  },
  {
    id: "esophageal", name: "Esophageal cancer", subtitle: "Esophageal squamous-cell carcinoma and adenocarcinoma",
    histologies: ["Esophageal squamous-cell carcinoma (ESCC)", "Esophageal adenocarcinoma (EAC)", "Barrett-associated neoplasia"],
    groups: [
      { title: "Squamous-cell carcinoma", note: "Predominantly somatic alterations; interpret with histology and tumour context.", genes: [
        {symbol:"TP53",role:"Major tumour-suppressor alteration",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation pathway",context:"Somatic"},{symbol:"NFE2L2",role:"Oxidative-stress response pathway",context:"Somatic"},{symbol:"KEAP1",role:"NRF2 pathway regulation",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"FAT1",role:"Cell adhesion and Hippo signalling",context:"Somatic"},{symbol:"CCND1",role:"Cell-cycle driver; amplification in subsets",context:"Somatic"}
      ]},
      { title: "Adenocarcinoma and inherited susceptibility", note: "Barrett-associated adenocarcinoma has a distinct molecular path; inherited risk assessment is history- and syndrome-dependent.", genes: [
        {symbol:"TP53",role:"Progression-associated tumour-suppressor alteration",context:"Somatic"},{symbol:"ERBB2",role:"HER2 amplification; predictive biomarker in selected disease",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK pathway",context:"Somatic"},{symbol:"SMAD4",role:"TGF-beta pathway tumour suppressor",context:"Somatic"},{symbol:"CDH1",role:"Hereditary diffuse gastric cancer syndrome; selected upper-GI risk",context:"Predisposition"},{symbol:"MSH2",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"},{symbol:"MLH1",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "gastric", name: "Gastric cancer", subtitle: "Gastric adenocarcinoma, including intestinal, diffuse and molecular subtypes",
    histologies: ["Intestinal-type adenocarcinoma", "Diffuse-type / signet-ring carcinoma", "EBV-positive and MSI-high molecular subtypes"],
    groups: [
      { title: "Somatic drivers and molecular subtypes", note: "Alterations vary across TCGA/ACRG molecular groups and tumour location.", genes: [
        {symbol:"TP53",role:"Common tumour-suppressor alteration",context:"Somatic"},{symbol:"ERBB2",role:"HER2 amplification; predictive biomarker in a subset",context:"Somatic"},{symbol:"EGFR",role:"Receptor tyrosine kinase; amplification in subsets",context:"Somatic"},{symbol:"MET",role:"Receptor tyrosine kinase; amplification in subsets",context:"Somatic"},{symbol:"FGFR2",role:"Amplification in a molecular subset",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"ARID1A",role:"Chromatin remodelling; enriched in selected subtypes",context:"Somatic"},{symbol:"RHOA",role:"Diffuse-type gastric cancer-associated driver",context:"Somatic"},{symbol:"CLDN18",role:"CLDN18-ARHGAP fusion / target context in a subset",context:"Somatic"}
      ]},
      { title: "Hereditary gastric cancer and DNA repair", note: "Germline testing is guided by age, histology, family history and recognised hereditary cancer criteria.", genes: [
        {symbol:"CDH1",role:"Hereditary diffuse gastric cancer",context:"Predisposition"},{symbol:"CTNNA1",role:"Hereditary diffuse gastric cancer predisposition",context:"Predisposition"},{symbol:"MLH1",role:"Lynch syndrome / mismatch repair",context:"Predisposition"},{symbol:"MSH2",role:"Lynch syndrome / mismatch repair",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome / mismatch repair",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome / mismatch repair",context:"Predisposition"},{symbol:"APC",role:"Familial adenomatous polyposis; gastric/duodenal risk",context:"Predisposition"},{symbol:"STK11",role:"Peutz–Jeghers syndrome",context:"Predisposition"},{symbol:"ATM",role:"DNA-damage response; inherited risk evidence is context-dependent",context:"Both"}
      ]}
    ]
  },
  {
    id: "colorectal", name: "Colorectal cancer", subtitle: "Colon and rectal adenocarcinoma, including hereditary polyposis and mismatch-repair syndromes",
    histologies: ["Colon adenocarcinoma", "Rectal adenocarcinoma", "Mucinous and signet-ring variants"],
    groups: [
      { title: "Core somatic pathways", note: "Classic adenoma–carcinoma and serrated pathways; variants are interpreted with tumour testing.", genes: [
        {symbol:"APC",role:"WNT pathway; early driver in many conventional adenomas",context:"Both"},{symbol:"KRAS",role:"RAS/MAPK pathway; predictive treatment context",context:"Somatic"},{symbol:"NRAS",role:"RAS/MAPK pathway; predictive treatment context",context:"Somatic"},{symbol:"BRAF",role:"V600E and serrated-pathway biology; predictive/prognostic context",context:"Somatic"},{symbol:"TP53",role:"Late progression-associated tumour suppressor",context:"Somatic"},{symbol:"SMAD4",role:"TGF-beta pathway",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"FBXW7",role:"Cell-cycle and NOTCH pathway regulation",context:"Somatic"},{symbol:"RNF43",role:"WNT pathway regulation",context:"Somatic"},{symbol:"POLE",role:"Proofreading deficiency / ultramutated subtype",context:"Both"}
      ]},
      { title: "Mismatch repair and hereditary polyposis", note: "Distinguish germline pathogenic variants from acquired tumour MMR loss; cascade testing requires counselling.", genes: [
        {symbol:"MLH1",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"MSH2",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"EPCAM",role:"3-prime deletions can silence MSH2",context:"Predisposition"},{symbol:"MUTYH",role:"MUTYH-associated polyposis",context:"Predisposition"},{symbol:"BMPR1A",role:"Juvenile polyposis syndrome",context:"Predisposition"},{symbol:"SMAD4",role:"Juvenile polyposis / hereditary haemorrhagic telangiectasia overlap",context:"Predisposition"},{symbol:"STK11",role:"Peutz–Jeghers syndrome",context:"Predisposition"},{symbol:"PTEN",role:"PTEN hamartoma tumour syndrome",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "liver", name: "Liver cancer", subtitle: "Hepatocellular carcinoma and intrahepatic primary liver malignancies",
    histologies: ["Hepatocellular carcinoma (HCC)", "Fibrolamellar carcinoma", "Combined hepatocellular-cholangiocarcinoma"],
    groups: [
      { title: "Hepatocellular carcinoma drivers", note: "Somatic landscape is influenced by underlying liver disease, aetiology and tumour subtype.", genes: [
        {symbol:"TERT",role:"Promoter mutation / telomerase activation",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor pathway",context:"Somatic"},{symbol:"CTNNB1",role:"WNT/beta-catenin pathway",context:"Somatic"},{symbol:"AXIN1",role:"WNT pathway regulation",context:"Somatic"},{symbol:"ARID1A",role:"Chromatin remodelling",context:"Somatic"},{symbol:"ARID2",role:"Chromatin remodelling",context:"Somatic"},{symbol:"NFE2L2",role:"Oxidative-stress response",context:"Somatic"},{symbol:"KEAP1",role:"NRF2 pathway regulation",context:"Somatic"},{symbol:"KMT2D",role:"Histone modification",context:"Somatic"},{symbol:"MET",role:"Receptor tyrosine kinase; subset context",context:"Somatic"}
      ]},
      { title: "Predisposition and rare molecular subtypes", note: "Most HCC is not caused by a single inherited cancer gene; consider inherited metabolic disorders in appropriate cases.", genes: [
        {symbol:"APC",role:"Familial adenomatous polyposis-associated hepatoblastoma risk (primarily childhood)",context:"Predisposition"},{symbol:"RB1",role:"Hereditary retinoblastoma and subsequent malignancy context",context:"Predisposition"},{symbol:"TERT",role:"Telomere biology; inherited variants in selected families",context:"Both"},{symbol:"CTNNB1",role:"DNAJB1-PRKACA-associated fibrolamellar pathway is distinct; CTNNB1 context is subtype-dependent",context:"Somatic"}
      ]}
    ]
  },
  {
    id: "pancreatic", name: "Pancreatic cancer", subtitle: "Pancreatic ductal adenocarcinoma and less common pancreatic neoplasms",
    histologies: ["Pancreatic ductal adenocarcinoma (PDAC)", "Acinar-cell carcinoma", "Pancreatic neuroendocrine tumour (distinct entity)"],
    groups: [
      { title: "Pancreatic ductal adenocarcinoma drivers", note: "Core PDAC drivers and pathway alterations; molecular testing depends on disease stage and treatment context.", genes: [
        {symbol:"KRAS",role:"Dominant oncogenic driver in most PDAC",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor alteration",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle control",context:"Both"},{symbol:"SMAD4",role:"TGF-beta pathway tumour suppressor",context:"Somatic"},{symbol:"GNAS",role:"Enriched in IPMN-associated neoplasia",context:"Somatic"},{symbol:"RNF43",role:"WNT pathway; cystic precursor context",context:"Somatic"},{symbol:"BRCA1",role:"Homologous recombination repair",context:"Both"},{symbol:"BRCA2",role:"Homologous recombination repair",context:"Both"},{symbol:"PALB2",role:"Homologous recombination repair",context:"Both"},{symbol:"ATM",role:"DNA-damage response",context:"Both"}
      ]},
      { title: "Inherited pancreatic cancer susceptibility", note: "Germline evaluation is relevant in selected/familial cases and, under many guidelines, broadly considered in PDAC; follow current local guidance.", genes: [
        {symbol:"CDKN2A",role:"Familial atypical multiple mole melanoma syndrome",context:"Predisposition"},{symbol:"STK11",role:"Peutz–Jeghers syndrome",context:"Predisposition"},{symbol:"PRSS1",role:"Hereditary pancreatitis-associated pancreatic cancer risk",context:"Predisposition"},{symbol:"MLH1",role:"Lynch syndrome",context:"Predisposition"},{symbol:"MSH2",role:"Lynch syndrome",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome",context:"Predisposition"},{symbol:"BRCA2",role:"Hereditary breast/ovarian/pancreatic cancer spectrum",context:"Predisposition"},{symbol:"BRCA1",role:"Hereditary cancer predisposition",context:"Predisposition"},{symbol:"PALB2",role:"Hereditary DNA-repair predisposition",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "biliary", name: "Biliary tract cancer", subtitle: "Intrahepatic and extrahepatic cholangiocarcinoma and gallbladder carcinoma",
    histologies: ["Intrahepatic cholangiocarcinoma (iCCA)", "Extrahepatic cholangiocarcinoma (eCCA)", "Gallbladder carcinoma"],
    groups: [
      { title: "Molecular drivers and target-associated alterations", note: "The molecular profile differs by anatomical site; selected alterations may guide approved targeted options in specific settings.", genes: [
        {symbol:"IDH1",role:"IDH1 mutation; enriched in a subset of iCCA",context:"Somatic"},{symbol:"FGFR2",role:"Fusions/rearrangements; enriched in iCCA",context:"Somatic"},{symbol:"BRAF",role:"BRAF V600E in a subset",context:"Somatic"},{symbol:"ERBB2",role:"HER2 amplification/overexpression; more frequent in selected eCCA/gallbladder cases",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK signalling; common in eCCA",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor alteration",context:"Somatic"},{symbol:"ARID1A",role:"Chromatin remodelling",context:"Somatic"},{symbol:"BAP1",role:"Chromatin regulation; subset of iCCA",context:"Somatic"},{symbol:"PBRM1",role:"Chromatin remodelling",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation",context:"Somatic"}
      ]},
      { title: "Mismatch repair and inherited risk contexts", note: "Inherited risk depends on syndrome and family history; most biliary tract cancers are sporadic.", genes: [
        {symbol:"MLH1",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"},{symbol:"MSH2",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"},{symbol:"MSH6",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"},{symbol:"PMS2",role:"Mismatch repair / Lynch syndrome",context:"Predisposition"},{symbol:"APC",role:"Familial adenomatous polyposis; ampullary/duodenal cancer spectrum",context:"Predisposition"},{symbol:"STK11",role:"Peutz–Jeghers syndrome; pancreatic and periampullary risk",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "small-bowel", name: "Small bowel cancer", subtitle: "Small-intestinal adenocarcinoma and related epithelial malignancies",
    histologies: ["Duodenal adenocarcinoma", "Jejunal and ileal adenocarcinoma", "Ampullary carcinoma (anatomically related; distinct classification)"],
    groups: [
      { title: "Somatic alterations", note: "Molecular patterns overlap partly with colorectal cancer but differ by site and histology.", genes: [
        {symbol:"APC",role:"WNT pathway",context:"Both"},{symbol:"KRAS",role:"RAS/MAPK signalling",context:"Somatic"},{symbol:"TP53",role:"Tumour-suppressor pathway",context:"Somatic"},{symbol:"SMAD4",role:"TGF-beta pathway",context:"Somatic"},{symbol:"BRAF",role:"MAPK pathway; subset",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"ERBB2",role:"HER2 amplification in a subset",context:"Somatic"},{symbol:"RNF43",role:"WNT pathway regulation",context:"Somatic"}
      ]},
      { title: "Hereditary predisposition", note: "Small-bowel adenocarcinoma is associated with several inherited syndromes; test according to phenotype and guidelines.", genes: [
        {symbol:"MLH1",role:"Lynch syndrome",context:"Predisposition"},{symbol:"MSH2",role:"Lynch syndrome",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome",context:"Predisposition"},{symbol:"APC",role:"Familial adenomatous polyposis",context:"Predisposition"},{symbol:"MUTYH",role:"MUTYH-associated polyposis",context:"Predisposition"},{symbol:"STK11",role:"Peutz–Jeghers syndrome",context:"Predisposition"},{symbol:"SMAD4",role:"Juvenile polyposis syndrome",context:"Predisposition"},{symbol:"BMPR1A",role:"Juvenile polyposis syndrome",context:"Predisposition"}
      ]}
    ]
  },
  {
    id: "anal", name: "Anal cancer", subtitle: "Anal canal squamous-cell carcinoma and less common anal malignancies",
    histologies: ["Anal squamous-cell carcinoma", "Anal adenocarcinoma", "Anal melanoma (rare)"],
    groups: [
      { title: "Tumour biology", note: "HPV-associated disease is common; host and viral factors are not represented by a single gene panel.", genes: [
        {symbol:"TP53",role:"Tumour-suppressor pathway; alterations vary with HPV status",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K signalling",context:"Somatic"},{symbol:"FBXW7",role:"NOTCH and cell-cycle regulation",context:"Somatic"},{symbol:"KMT2D",role:"Chromatin modification",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation; p16 is also an HPV-associated surrogate marker",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation",context:"Somatic"}
      ]},
      { title: "Inherited cancer contexts", note: "No single high-penetrance hereditary anal cancer gene is established; assess broader syndrome history when indicated.", genes: [
        {symbol:"MSH2",role:"Lynch syndrome; colorectal and selected lower-GI cancer spectrum",context:"Predisposition"},{symbol:"MLH1",role:"Lynch syndrome",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome",context:"Predisposition"}
      ]}
    ]
  }
];


const additionalCatalogues: Record<"gynecology" | "head-neck" | "brain" | "infertility", Cancer[]> = {
  gynecology: [
    { id:"ovarian-genomic", name:"Ovarian / fallopian tube cancer", subtitle:"High-grade serous, endometrioid, clear-cell and mucinous carcinomas", histologies:["High-grade serous carcinoma","Endometrioid and clear-cell carcinoma","Mucinous ovarian carcinoma"], groups:[
      {title:"Hereditary susceptibility and homologous recombination",note:"Germline predisposition genes; tumour HRD and germline status are related but not interchangeable.",genes:[
        {symbol:"BRCA1",role:"High-penetrance hereditary ovarian cancer; homologous recombination repair",context:"Predisposition"},{symbol:"BRCA2",role:"High-penetrance hereditary ovarian cancer; homologous recombination repair",context:"Predisposition"},{symbol:"RAD51C",role:"Moderate-risk ovarian cancer susceptibility",context:"Predisposition"},{symbol:"RAD51D",role:"Ovarian cancer susceptibility; homologous recombination repair",context:"Predisposition"},{symbol:"BRIP1",role:"Ovarian cancer susceptibility gene",context:"Predisposition"},{symbol:"PALB2",role:"DNA repair; risk varies by cancer type and family history",context:"Predisposition"},{symbol:"ATM",role:"DNA damage response; moderate-risk context",context:"Predisposition"}
      ]},
      {title:"Tumour drivers and predictive biomarkers",note:"Somatic alterations and biomarkers; interpret by histology and validated assay.",genes:[
        {symbol:"TP53",role:"Near-universal driver in high-grade serous ovarian carcinoma",context:"Somatic"},{symbol:"CCNE1",role:"Amplification in a subset of high-grade serous carcinoma",context:"Somatic"},{symbol:"NF1",role:"RAS pathway alteration in ovarian carcinoma subsets",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway; enriched in selected histologies",context:"Somatic"},{symbol:"ARID1A",role:"Chromatin remodelling; common in clear-cell/endometrioid subtypes",context:"Somatic"},{symbol:"KRAS",role:"RAS pathway; mucinous and low-grade serous contexts",context:"Somatic"},{symbol:"BRAF",role:"MAPK pathway; low-grade serous subset",context:"Somatic"}
      ]},
      {title:"Lynch syndrome",note:"MMR genes are relevant to inherited risk and tumour MSI/MMR testing.",genes:[
        {symbol:"MLH1",role:"Mismatch repair; Lynch syndrome",context:"Both"},{symbol:"MSH2",role:"Mismatch repair; Lynch syndrome",context:"Both"},{symbol:"MSH6",role:"Mismatch repair; Lynch syndrome",context:"Both"},{symbol:"PMS2",role:"Mismatch repair; Lynch syndrome",context:"Both"},{symbol:"EPCAM",role:"3′ deletions can silence MSH2",context:"Predisposition"}
      ]}
    ]},
    {id:"endometrial-genomic",name:"Endometrial cancer",subtitle:"Endometrioid, serous, clear-cell and carcinosarcoma molecular groups",histologies:["POLE-ultramutated","Mismatch-repair deficient / MSI-high","p53-abnormal","NSMP"],groups:[
      {title:"Molecular classification and tumour drivers",note:"Molecular classes are based on integrated pathology and molecular testing, not one gene alone.",genes:[
        {symbol:"POLE",role:"Exonuclease-domain mutations define POLE-ultramutated subgroup",context:"Somatic"},{symbol:"TP53",role:"p53-abnormal molecular subgroup; frequent in serous carcinoma",context:"Somatic"},{symbol:"PTEN",role:"PI3K pathway tumour suppressor; frequent in endometrioid carcinoma",context:"Both"},{symbol:"PIK3CA",role:"PI3K pathway driver",context:"Somatic"},{symbol:"PIK3R1",role:"PI3K pathway alteration",context:"Somatic"},{symbol:"ARID1A",role:"Chromatin remodelling",context:"Somatic"},{symbol:"KRAS",role:"RAS/MAPK pathway",context:"Somatic"},{symbol:"CTNNB1",role:"WNT/β-catenin pathway; subset of endometrioid tumours",context:"Somatic"}
      ]},
      {title:"Hereditary predisposition and MMR",note:"Established inherited endometrial cancer syndromes include Lynch syndrome and PTEN hamartoma tumour syndrome.",genes:[
        {symbol:"MLH1",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"MSH2",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"MSH6",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"PMS2",role:"Lynch syndrome; mismatch repair",context:"Predisposition"},{symbol:"EPCAM",role:"MSH2 silencing through 3′ deletions",context:"Predisposition"},{symbol:"PTEN",role:"PTEN hamartoma tumour syndrome",context:"Predisposition"}
      ]}
    ]},
    {id:"cervical-genomic",name:"Cervical cancer",subtitle:"Squamous-cell carcinoma and adenocarcinoma",histologies:["HPV-associated squamous-cell carcinoma","HPV-associated adenocarcinoma","HPV-independent adenocarcinoma"],groups:[
      {title:"Somatic alterations",note:"HPV oncogene activity is central in most cervical cancers; host-gene alterations vary by histology and HPV status.",genes:[
        {symbol:"PIK3CA",role:"Common PI3K pathway alteration",context:"Somatic"},{symbol:"EP300",role:"Chromatin and transcriptional regulation",context:"Somatic"},{symbol:"FBXW7",role:"NOTCH and cell-cycle regulation",context:"Somatic"},{symbol:"PTEN",role:"PI3K pathway tumour suppressor",context:"Somatic"},{symbol:"KRAS",role:"RAS pathway; subset of adenocarcinoma",context:"Somatic"},{symbol:"ERBB2",role:"Amplification/activation in a subset",context:"Somatic"},{symbol:"STK11",role:"Altered in selected HPV-independent gastric-type tumours",context:"Somatic"},{symbol:"TP53",role:"Alterations enriched in selected HPV-independent subtypes",context:"Somatic"}
      ]},
      {title:"Rare inherited contexts",note:"No single common high-penetrance cervical cancer gene; evaluate hereditary syndromes based on personal/family history.",genes:[
        {symbol:"STK11",role:"Peutz–Jeghers syndrome; rare cervical gastric-type adenocarcinoma association",context:"Predisposition"},{symbol:"DICER1",role:"Rare cervical embryonal rhabdomyosarcoma predisposition context",context:"Predisposition"}
      ]}
    ]},
    {id:"vulvar-vaginal-genomic",name:"Vulvar and vaginal cancers",subtitle:"Squamous-cell carcinoma and rare HPV-independent subtypes",histologies:["HPV-associated squamous carcinoma","HPV-independent differentiated pathway","Rare vaginal clear-cell carcinoma"],groups:[
      {title:"Tumour pathways",note:"Molecular patterns differ between HPV-associated and HPV-independent disease.",genes:[
        {symbol:"TP53",role:"Alteration in HPV-independent pathway",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle control; p16 overexpression can be an HPV surrogate",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation",context:"Somatic"},{symbol:"FAT1",role:"Cell adhesion and Hippo signalling",context:"Somatic"}
      ]},
      {title:"Rare hereditary contexts",note:"These are uncommon syndrome associations, not routine screening genes for all patients.",genes:[
        {symbol:"DICER1",role:"Rare association with embryonal rhabdomyosarcoma of cervix/vagina",context:"Predisposition"},{symbol:"PTEN",role:"PTEN hamartoma tumour syndrome; assess broader phenotype",context:"Predisposition"}
      ]}
    ]}
  ],
  "head-neck": [
    {id:"thyroid-genomic",name:"Thyroid cancer",subtitle:"Papillary, follicular, medullary and anaplastic thyroid carcinoma",histologies:["Papillary thyroid carcinoma","Follicular thyroid carcinoma","Medullary thyroid carcinoma","Anaplastic thyroid carcinoma"],groups:[
      {title:"Differentiated thyroid cancer drivers",note:"Alterations are subtype-specific; fusion testing and mutation testing depend on clinical context.",genes:[
        {symbol:"BRAF",role:"BRAF V600E and MAPK pathway; papillary and anaplastic subsets",context:"Somatic"},{symbol:"HRAS",role:"RAS-family pathway alteration in follicular-patterned tumours",context:"Somatic"},{symbol:"KRAS",role:"RAS-family pathway alteration in follicular-patterned tumours",context:"Somatic"},{symbol:"NRAS",role:"RAS-family pathway alteration in follicular-patterned tumours",context:"Somatic"},{symbol:"RET",role:"RET fusions in papillary thyroid carcinoma",context:"Somatic"},{symbol:"NTRK1",role:"NTRK fusion in a subset of thyroid cancers",context:"Somatic"},{symbol:"NTRK3",role:"NTRK fusion in a subset of thyroid cancers",context:"Somatic"},{symbol:"TERT",role:"Promoter mutations associated with aggressive behaviour in selected subtypes",context:"Somatic"},{symbol:"TP53",role:"Progression-associated alteration, especially anaplastic disease",context:"Somatic"}
      ]},
      {title:"Medullary thyroid cancer and inherited syndromes",note:"Germline RET testing is central in medullary thyroid carcinoma; evaluate MEN2 and family history.",genes:[
        {symbol:"RET",role:"Germline MEN2 / familial medullary thyroid carcinoma; somatic driver also occurs",context:"Both"},{symbol:"DICER1",role:"Familial non-medullary thyroid tumour predisposition in selected syndrome contexts",context:"Predisposition"},{symbol:"PTEN",role:"PTEN hamartoma tumour syndrome",context:"Predisposition"},{symbol:"APC",role:"Familial adenomatous polyposis; cribriform-morular papillary thyroid carcinoma",context:"Predisposition"},{symbol:"CHEK2",role:"Reported susceptibility; not a stand-alone indication",context:"Predisposition"}
      ]}
    ]},
    {id:"oral-pharyngeal-genomic",name:"Oral cavity and oropharyngeal cancer",subtitle:"Head and neck squamous-cell carcinoma (HNSCC)",histologies:["Oral cavity squamous-cell carcinoma","HPV-associated oropharyngeal carcinoma","HPV-negative HNSCC"],groups:[
      {title:"Somatic drivers and pathways",note:"HPV status changes the molecular landscape; viral E6/E7 are not human genes and are not listed as genes.",genes:[
        {symbol:"TP53",role:"Major tumour suppressor, especially HPV-negative disease",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle control",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway activation",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation and tumour suppression",context:"Somatic"},{symbol:"FAT1",role:"Cell adhesion / Hippo pathway",context:"Somatic"},{symbol:"CASP8",role:"Apoptosis pathway alteration",context:"Somatic"},{symbol:"HRAS",role:"RAS pathway; subset of oral cavity cancers",context:"Somatic"},{symbol:"EGFR",role:"Receptor tyrosine kinase pathway and amplification",context:"Somatic"},{symbol:"NSD1",role:"Chromatin regulation; subset of HPV-negative HNSCC",context:"Somatic"}
      ]},
      {title:"Rare inherited susceptibility",note:"Inherited cancer predisposition is uncommon; assess syndromic context rather than treating common somatic drivers as germline genes.",genes:[
        {symbol:"CDKN2A",role:"Rare familial melanoma/pancreatic cancer syndrome; not a general HNSCC panel gene",context:"Predisposition"},{symbol:"TP53",role:"Li-Fraumeni syndrome; rare head/neck tumour context",context:"Predisposition"},{symbol:"FANCA",role:"Fanconi anaemia; markedly increased head and neck SCC risk",context:"Predisposition"}
      ]}
    ]},
    {id:"laryngeal-hypopharyngeal-genomic",name:"Laryngeal and hypopharyngeal cancer",subtitle:"Squamous-cell carcinomas of the larynx and hypopharynx",histologies:["Glottic and supraglottic SCC","Hypopharyngeal SCC"],groups:[
      {title:"Somatic molecular alterations",note:"Mostly somatic pathway alterations; tobacco exposure and HPV status influence tumour biology.",genes:[
        {symbol:"TP53",role:"Common tumour-suppressor alteration",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway",context:"Somatic"},{symbol:"FAT1",role:"Cell adhesion and Hippo signalling",context:"Somatic"},{symbol:"NOTCH1",role:"Squamous differentiation",context:"Somatic"},{symbol:"EGFR",role:"Receptor tyrosine kinase signalling",context:"Somatic"},{symbol:"NFE2L2",role:"Oxidative stress response pathway",context:"Somatic"}
      ]}
    ]},
    {id:"salivary-genomic",name:"Salivary gland cancers",subtitle:"Mucoepidermoid, adenoid cystic and secretory carcinomas",histologies:["Mucoepidermoid carcinoma","Adenoid cystic carcinoma","Secretory carcinoma"],groups:[
      {title:"Defining and recurrent molecular events",note:"Fusion events can be diagnostically important; confirm with validated RNA/DNA assays.",genes:[
        {symbol:"CRTC1",role:"CRTC1::MAML2 fusion partner in mucoepidermoid carcinoma",context:"Somatic"},{symbol:"MAML2",role:"MAML2 fusion partner in mucoepidermoid carcinoma",context:"Somatic"},{symbol:"MYB",role:"MYB::NFIB fusion / activation in adenoid cystic carcinoma",context:"Somatic"},{symbol:"NFIB",role:"Fusion partner in adenoid cystic carcinoma",context:"Somatic"},{symbol:"ETV6",role:"ETV6::NTRK3 fusion in secretory carcinoma",context:"Somatic"},{symbol:"NTRK3",role:"Actionable fusion partner in secretory carcinoma",context:"Somatic"},{symbol:"NOTCH1",role:"Alteration in subsets of adenoid cystic carcinoma",context:"Somatic"},{symbol:"KIT",role:"Expression/alteration reported in adenoid cystic carcinoma; not uniformly actionable",context:"Somatic"}
      ]}
    ]},
    {id:"nasopharyngeal-genomic",name:"Nasopharyngeal carcinoma",subtitle:"EBV-associated non-keratinizing and other nasopharyngeal carcinomas",histologies:["Non-keratinizing NPC","Keratinizing SCC"],groups:[
      {title:"Tumour-associated genes",note:"EBV biology is central in endemic non-keratinizing NPC; circulating EBV DNA is not a host gene.",genes:[
        {symbol:"TP53",role:"Tumour-suppressor alteration",context:"Somatic"},{symbol:"CDKN2A",role:"Cell-cycle regulation",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway",context:"Somatic"},{symbol:"TRAF3",role:"NF-κB pathway regulator; recurrently altered in a subset",context:"Somatic"},{symbol:"CYLD",role:"NF-κB pathway regulator",context:"Somatic"},{symbol:"KMT2D",role:"Chromatin regulation",context:"Somatic"},{symbol:"B2M",role:"Antigen presentation / immune escape",context:"Somatic"}
      ]}
    ]}
  ],
  brain: [
    {id:"diffuse-glioma-genomic",name:"Diffuse gliomas and glioblastoma",subtitle:"Adult and paediatric diffuse glioma molecular groups",histologies:["Astrocytoma, IDH-mutant","Oligodendroglioma, IDH-mutant and 1p/19q-codeleted","Glioblastoma, IDH-wildtype","Diffuse midline glioma, H3 K27-altered"],groups:[
      {title:"Astrocytoma and oligodendroglioma",note:"Integrated diagnosis requires histology plus IDH status, 1p/19q status and other defining markers.",genes:[
        {symbol:"IDH1",role:"Defining mutation in many IDH-mutant diffuse gliomas",context:"Somatic"},{symbol:"IDH2",role:"Alternative IDH-mutant glioma driver",context:"Somatic"},{symbol:"ATRX",role:"Alteration supports astrocytoma lineage in context",context:"Somatic"},{symbol:"TP53",role:"Common co-alteration in IDH-mutant astrocytoma",context:"Somatic"},{symbol:"CIC",role:"Frequently altered in oligodendroglioma",context:"Somatic"},{symbol:"FUBP1",role:"Frequently altered in oligodendroglioma",context:"Somatic"},{symbol:"TERT",role:"Promoter mutation common in oligodendroglioma and glioblastoma",context:"Somatic"},{symbol:"CDKN2A",role:"Homozygous deletion contributes to grading of IDH-mutant astrocytoma",context:"Somatic"},{symbol:"CDKN2B",role:"Often co-deleted with CDKN2A",context:"Somatic"}
      ]},
      {title:"Glioblastoma and paediatric high-grade glioma",note:"Molecular features are interpreted with age, location and methylation class.",genes:[
        {symbol:"EGFR",role:"Amplification and EGFRvIII in a subset of glioblastoma",context:"Somatic"},{symbol:"PTEN",role:"PI3K pathway tumour suppressor",context:"Somatic"},{symbol:"NF1",role:"RAS pathway tumour suppressor",context:"Somatic"},{symbol:"PDGFRA",role:"Amplification/activation in selected high-grade gliomas",context:"Somatic"},{symbol:"H3-3A",role:"H3 G34 alteration in diffuse hemispheric glioma",context:"Somatic"},{symbol:"H3C2",role:"Histone H3 K27 alteration in selected midline gliomas",context:"Somatic"},{symbol:"ACVR1",role:"Altered in a subset of diffuse midline glioma",context:"Somatic"},{symbol:"ATRX",role:"Chromatin and telomere maintenance",context:"Somatic"}
      ]}
    ]},
    {id:"meningioma-genomic",name:"Meningioma",subtitle:"Meningioma molecular subgroups and higher-grade progression",histologies:["NF2-altered","AKT1/TRAF7/KLF4-associated","SMARCE1/BAP1-associated subtypes"],groups:[
      {title:"Recurrent somatic drivers",note:"Molecular drivers vary by location, histology and grade.",genes:[
        {symbol:"NF2",role:"Common tumour-suppressor alteration",context:"Somatic"},{symbol:"AKT1",role:"AKT1 E17K in a subset",context:"Somatic"},{symbol:"TRAF7",role:"Recurrent alteration, often with KLF4",context:"Somatic"},{symbol:"KLF4",role:"KLF4 K409Q in secretory meningioma context",context:"Somatic"},{symbol:"SMO",role:"Hedgehog pathway driver in a subset",context:"Somatic"},{symbol:"PIK3CA",role:"PI3K pathway",context:"Somatic"},{symbol:"POLR2A",role:"Molecular subset marker/driver",context:"Somatic"},{symbol:"TERT",role:"Promoter mutation associated with aggressive progression",context:"Somatic"},{symbol:"CDKN2A",role:"Homozygous deletion associated with CNS WHO grade 3",context:"Somatic"}
      ]},
      {title:"Inherited predisposition and rare subtypes",note:"Consider germline evaluation in young age, multiple tumours or syndromic features.",genes:[
        {symbol:"NF2",role:"Neurofibromatosis type 2-related schwannomatosis",context:"Predisposition"},{symbol:"SMARCE1",role:"Familial clear-cell meningioma predisposition",context:"Predisposition"},{symbol:"BAP1",role:"BAP1 tumour predisposition; rhabdoid meningioma context",context:"Predisposition"}
      ]}
    ]},
    {id:"medulloblastoma-genomic",name:"Medulloblastoma",subtitle:"WNT-activated, SHH-activated and non-WNT/non-SHH molecular groups",histologies:["WNT-activated","SHH-activated, TP53-wildtype or mutant","Group 3 / Group 4 (non-WNT/non-SHH)"],groups:[
      {title:"Molecular subgroup drivers",note:"Subgroup assignment and risk stratification require integrated molecular testing.",genes:[
        {symbol:"CTNNB1",role:"WNT pathway activation",context:"Somatic"},{symbol:"APC",role:"WNT pathway; germline FAP can predispose",context:"Both"},{symbol:"PTCH1",role:"SHH pathway driver",context:"Both"},{symbol:"SUFU",role:"SHH pathway tumour suppressor; germline predisposition in selected cases",context:"Both"},{symbol:"SMO",role:"SHH pathway activation",context:"Somatic"},{symbol:"TP53",role:"Alteration defines high-risk subset of SHH medulloblastoma",context:"Somatic"},{symbol:"MYC",role:"Amplification in a subset, especially Group 3",context:"Somatic"},{symbol:"MYCN",role:"Amplification in SHH and non-WNT/non-SHH subsets",context:"Somatic"},{symbol:"KDM6A",role:"Chromatin regulator altered in a subset",context:"Somatic"}
      ]}
    ]},
    {id:"ependymoma-genomic",name:"Ependymoma",subtitle:"Supratentorial, posterior fossa and spinal molecular groups",histologies:["ZFTA fusion-positive","YAP1 fusion-positive","Posterior fossa PFA/PFB","Spinal ependymoma"],groups:[
      {title:"Fusion and molecular-group markers",note:"Fusion and methylation-class assessment are often more informative than a single point mutation.",genes:[
        {symbol:"ZFTA",role:"ZFTA fusion defines a major supratentorial subgroup",context:"Somatic"},{symbol:"RELA",role:"Common ZFTA::RELA fusion partner",context:"Somatic"},{symbol:"YAP1",role:"Fusion-defined supratentorial subgroup",context:"Somatic"},{symbol:"NF2",role:"Altered in a subset of spinal ependymomas",context:"Somatic"},{symbol:"MYCN",role:"Amplification in aggressive spinal ependymoma subset",context:"Somatic"},{symbol:"EZHIP",role:"Overexpression associated with posterior fossa group A",context:"Somatic"}
      ]}
    ]}
  ],
  infertility: [
    {id:"male-azoospermia-genomic",name:"Male infertility · Azoospermia",subtitle:"Non-obstructive azoospermia and selected obstructive causes",histologies:["Spermatogenic failure","Y-chromosome AZF microdeletions","Congenital bilateral absence of vas deferens"],groups:[
      {title:"Chromosomal and Y-chromosome causes",note:"Karyotype and validated Y-chromosome microdeletion testing are distinct from single-gene sequencing.",genes:[
        {symbol:"SRY",role:"Sex development; selected 46,XX testicular DSD contexts",context:"Germline"},{symbol:"TSPY1",role:"Y-chromosome gene cluster; spermatogenic biology (not a standalone routine monogenic test)",context:"Germline"},{symbol:"USP9Y",role:"AZFa region; deletion can be associated with severe spermatogenic failure",context:"Germline"},{symbol:"DDX3Y",role:"AZFa region; spermatogenesis",context:"Germline"},{symbol:"RBMY1",role:"AZFb region; spermatogenesis",context:"Germline"},{symbol:"DAZ",role:"AZFc region; germ-cell development",context:"Germline"}
      ]},
      {title:"Monogenic causes",note:"Select genes by phenotype, semen profile, hormones and examination; many rare-gene associations require specialist interpretation.",genes:[
        {symbol:"TEX11",role:"Meiotic arrest and non-obstructive azoospermia",context:"Germline"},{symbol:"NR5A1",role:"46,XY DSD and spermatogenic failure spectrum",context:"Germline"},{symbol:"DMRT1",role:"Testis development and spermatogenic failure",context:"Germline"},{symbol:"AR",role:"Androgen insensitivity spectrum",context:"Germline"},{symbol:"M1AP",role:"Meiotic arrest / spermatogenic failure",context:"Germline"},{symbol:"MEI1",role:"Meiotic failure",context:"Germline"},{symbol:"SYCE1",role:"Synaptonemal complex; meiotic arrest",context:"Germline"},{symbol:"STAG3",role:"Meiotic cohesin; spermatogenic failure",context:"Germline"},{symbol:"FANCM",role:"Meiotic recombination; selected spermatogenic failure",context:"Germline"}
      ]}
    ]},
    {id:"male-obstructive-genomic",name:"Male infertility · Obstructive azoospermia",subtitle:"Congenital absence of vas deferens and CFTR-related disease",histologies:["CBAVD","CFTR-related disorder"],groups:[
      {title:"Established gene association",note:"CFTR testing should include appropriate variant interpretation and partner testing where reproductive planning requires it.",genes:[
        {symbol:"CFTR",role:"Biallelic pathogenic variants cause cystic fibrosis; selected variants cause CBAVD",context:"Germline"}
      ]}
    ]},
    {id:"male-sperm-morphology-genomic",name:"Male infertility · Sperm morphology disorders",subtitle:"Globozoospermia, macrozoospermia and related monomorphic sperm defects",histologies:["Globozoospermia","Macrozoospermia","Multiple morphological abnormalities of the sperm flagella"],groups:[
      {title:"Phenotype-associated genes",note:"Strong phenotype-to-gene matching is essential; not every abnormal morphology has a monogenic cause.",genes:[
        {symbol:"DPY19L2",role:"Major cause of autosomal recessive globozoospermia",context:"Germline"},{symbol:"SPATA16",role:"Globozoospermia in a subset",context:"Germline"},{symbol:"AURKC",role:"Macrozoospermia with large-headed, often polyploid sperm",context:"Germline"},{symbol:"SUN5",role:"Acephalic spermatozoa syndrome",context:"Germline"},{symbol:"PMFBP1",role:"Acephalic spermatozoa syndrome",context:"Germline"},{symbol:"ACTL7A",role:"Sperm head/acrosome abnormalities",context:"Germline"}
      ]}
    ]},
    {id:"male-asthenozoospermia-genomic",name:"Male infertility · Asthenozoospermia and flagellar disorders",subtitle:"Immotile cilia and multiple morphological abnormalities of the sperm flagella",histologies:["Primary ciliary dyskinesia","MMAF","Severe isolated asthenozoospermia"],groups:[
      {title:"Cilia and flagella genes",note:"Biallelic variants in motile-cilia genes can cause respiratory PCD and male infertility; phenotype varies by gene.",genes:[
        {symbol:"DNAH1",role:"MMAF and severe asthenozoospermia",context:"Germline"},{symbol:"CFAP43",role:"Sperm flagellar structural defect / MMAF",context:"Germline"},{symbol:"CFAP44",role:"Sperm flagellar structural defect / MMAF",context:"Germline"},{symbol:"CATSPER1",role:"Sperm calcium channel; impaired hyperactivation",context:"Germline"},{symbol:"CATSPER2",role:"Sperm calcium channel; male infertility",context:"Germline"},{symbol:"TTC29",role:"Flagellar assembly and motility",context:"Germline"},{symbol:"DNAH5",role:"Primary ciliary dyskinesia; male infertility from ciliary dysfunction",context:"Germline"},{symbol:"DNAI1",role:"Primary ciliary dyskinesia",context:"Germline"},{symbol:"CFAP300",role:"Primary ciliary dyskinesia",context:"Germline"}
      ]}
    ]},
    {id:"male-endocrine-genomic",name:"Male infertility · Hypogonadotropic hypogonadism",subtitle:"Congenital GnRH deficiency and disorders of gonadal development",histologies:["Kallmann syndrome","Normosmic congenital hypogonadotropic hypogonadism","Selected 46,XY DSD"],groups:[
      {title:"GnRH and pituitary axis genes",note:"Use endocrine phenotype, olfaction, pubertal history and inheritance to guide testing.",genes:[
        {symbol:"ANOS1",role:"X-linked Kallmann syndrome",context:"Germline"},{symbol:"FGFR1",role:"Kallmann syndrome / congenital hypogonadotropic hypogonadism",context:"Germline"},{symbol:"GNRHR",role:"Normosmic congenital hypogonadotropic hypogonadism",context:"Germline"},{symbol:"GNRH1",role:"Congenital GnRH deficiency",context:"Germline"},{symbol:"KISS1R",role:"GnRH activation pathway; hypogonadotropic hypogonadism",context:"Germline"},{symbol:"TAC3",role:"Neurokinin B pathway",context:"Germline"},{symbol:"TACR3",role:"Neurokinin B receptor pathway",context:"Germline"},{symbol:"CHD7",role:"CHARGE syndrome / Kallmann spectrum",context:"Germline"},{symbol:"PROKR2",role:"Kallmann syndrome and GnRH deficiency",context:"Germline"}
      ]}
    ]}
  ]
};

const allCatalogueRecords: Cancer[] = [
  ...cancers,
  ...additionalCatalogues.gynecology,
  ...additionalCatalogues["head-neck"],
  ...additionalCatalogues.brain,
  ...additionalCatalogues.infertility,
];

const catalogueDomain: Record<string, DiseaseDomain> = {
  kidney:"urology", bladder:"urology", prostate:"urology", testis:"urology",
  esophageal:"gastrointestinal", gastric:"gastrointestinal", colorectal:"gastrointestinal",
  liver:"gastrointestinal", pancreatic:"gastrointestinal", biliary:"gastrointestinal",
  "small-bowel":"gastrointestinal", anal:"gastrointestinal",
  "ovarian-genomic":"gynecology", "endometrial-genomic":"gynecology", "cervical-genomic":"gynecology", "vulvar-vaginal-genomic":"gynecology",
  "thyroid-genomic":"head-neck", "oral-pharyngeal-genomic":"head-neck", "laryngeal-hypopharyngeal-genomic":"head-neck", "salivary-genomic":"head-neck", "nasopharyngeal-genomic":"head-neck",
  "diffuse-glioma-genomic":"brain", "meningioma-genomic":"brain", "medulloblastoma-genomic":"brain", "ependymoma-genomic":"brain",
  "male-azoospermia-genomic":"infertility", "male-obstructive-genomic":"infertility", "male-sperm-morphology-genomic":"infertility", "male-asthenozoospermia-genomic":"infertility", "male-endocrine-genomic":"infertility"
};

function CancerCard({ cancer }: { cancer: Cancer }) {
  const [query, setQuery] = useState("");
  const allGenes = cancer.groups.flatMap((g) => g.genes);
  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cancer.groups.map((group) => ({...group, genes: group.genes.filter((gene) => !q || gene.symbol.toLowerCase().includes(q) || gene.role.toLowerCase().includes(q))})).filter((group) => group.genes.length);
  }, [cancer, query]);
  const uniqueCount = new Set(allGenes.map((g) => g.symbol)).size;
  return (
    <article id={cancer.id} className="card scroll-mt-24 overflow-hidden">
      <details className="group" open>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0"><span className="block text-lg font-bold text-slate-900 dark:text-white">{cancer.name}</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{cancer.subtitle}</span><span className="mt-2 inline-flex flex-wrap gap-2"><span className="chip"><Dna size={12}/>{uniqueCount} catalogue entries</span><span className="chip">{cancer.groups.length} gene groups</span></span></span>
          <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180"/>
        </summary>
        <div className="border-t border-slate-200/70 px-5 pb-5 pt-4 dark:border-slate-800">
          <div className="mb-4 flex flex-wrap gap-2">{cancer.histologies.map((h)=><span key={h} className="chip">{h}</span>)}</div>
          <label className="relative mb-4 block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="input-base pl-9" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Filter genes in this cancer…" aria-label={`Filter ${cancer.name} genes`}/></label>
          <div className="space-y-4">
            {filteredGroups.map((group)=><section key={group.title}><h3 className="font-semibold text-slate-800 dark:text-slate-100">{group.title}</h3><p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{group.note}</p><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{group.genes.map((gene)=><div key={gene.symbol} className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-950/40"><div className="flex items-center justify-between gap-2"><Link href={`/search?q=${encodeURIComponent(gene.symbol)}`} className="font-bold text-teal-700 hover:underline dark:text-teal-300">{gene.symbol}</Link><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{gene.context}</span></div><p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{gene.role}</p><div className="mt-2 flex gap-3 text-[11px]"><a className="inline-flex items-center gap-1 text-slate-500 hover:text-teal-600" href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(gene.symbol)}[Gene Name]`} target="_blank" rel="noreferrer">NCBI Gene <ExternalLink size={10}/></a><a className="inline-flex items-center gap-1 text-slate-500 hover:text-teal-600" href={`https://www.ncbi.nlm.nih.gov/clinvar/?term=${encodeURIComponent(gene.symbol)}[gene]`} target="_blank" rel="noreferrer">ClinVar <ExternalLink size={10}/></a></div></div>)}</div></section>)}
            {filteredGroups.length===0 ? <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700">No genes match this filter.</p> : null}
          </div>
        </div>
      </details>
    </article>
  );
}

type DiseaseDomain = "all" | "urology" | "gastrointestinal" | "gynecology" | "head-neck" | "brain" | "infertility";

const diseaseDomains: { id: DiseaseDomain; label: string; fa: string; description: string }[] = [
  { id: "all", label: "All domains", fa: "همه شاخه‌ها", description: "All genomic cancer and reproductive-genetics catalogues." },
  { id: "urology", label: "Urology", fa: "اورولوژی", description: "Kidney, bladder, prostate and testicular cancers." },
  { id: "gastrointestinal", label: "Gastrointestinal", fa: "گوارش", description: "Oesophageal, gastric, colorectal, liver, pancreatic, biliary, small-bowel and anal cancers." },
  { id: "gynecology", label: "Gynecology", fa: "زنان", description: "Genomically characterised ovarian, endometrial, cervical, uterine, vulvar and vaginal cancers." },
  { id: "head-neck", label: "Head & Neck", fa: "سر و گردن", description: "Genomically characterised thyroid, oral cavity, pharyngeal, laryngeal and salivary cancers." },
  { id: "brain", label: "Brain & CNS", fa: "مغز و سیستم عصبی", description: "Molecularly classified gliomas, glioblastoma, meningioma, medulloblastoma and other CNS tumours." },
  { id: "infertility", label: "Infertility Genetics", fa: "ژنتیک ناباروری", description: "Genetic causes of male and female infertility, including chromosomal, monogenic and spermatogenesis-related disorders." },
];

const domainForCancer: Record<string, DiseaseDomain> = {
  kidney: "urology", bladder: "urology", prostate: "urology", testis: "urology",
  esophageal: "gastrointestinal", gastric: "gastrointestinal", colorectal: "gastrointestinal",
  liver: "gastrointestinal", pancreatic: "gastrointestinal", biliary: "gastrointestinal",
  "small-bowel": "gastrointestinal", anal: "gastrointestinal",
  ...Object.fromEntries(Object.entries(catalogueDomain).filter(([id]) => !["kidney","bladder","prostate","testis","esophageal","gastric","colorectal","liver","pancreatic","biliary","small-bowel","anal"].includes(id))),
};

export function CancerDiseaseCatalog() {
  const [catalogQuery, setCatalogQuery] = useState("");
  const [activeDomain, setActiveDomain] = useState<DiseaseDomain>("all");
  const visibleCancers = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return allCatalogueRecords.filter((cancer) => {
      if (activeDomain !== "all" && domainForCancer[cancer.id] !== activeDomain) return false;
      if (!q) return true;
      const searchable = [
        cancer.name, cancer.subtitle, ...cancer.histologies,
        ...cancer.groups.flatMap((group) => [
          group.title, group.note,
          ...group.genes.flatMap((gene) => [gene.symbol, gene.role, gene.context]),
        ]),
      ].join(" ").toLowerCase();
      return searchable.includes(q);
    });
  }, [catalogQuery, activeDomain]);

  const selectedDomain = diseaseDomains.find((domain) => domain.id === activeDomain)!;
  const domainHasDedicatedCatalogue = true;

  return (
    <section className="space-y-4">
      <div>
        <p className="eyebrow">Genomic disease knowledge base</p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Diseases · Genomics Explorer</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Organ-system navigation for cancers with genomic relevance and genetically defined reproductive disorders. This section excludes general non-genomic diseases.
        </p>
      </div>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" aria-label="Disease genomic categories">
        {diseaseDomains.map((domain) => (
          <button
            key={domain.id}
            type="button"
            onClick={() => setActiveDomain(domain.id)}
            aria-pressed={activeDomain === domain.id}
            className={`rounded-xl border px-3 py-3 text-left transition ${activeDomain === domain.id
              ? "border-teal-500 bg-teal-50 text-teal-800 shadow-sm dark:border-teal-700 dark:bg-teal-950/40 dark:text-teal-200"
              : "border-slate-200 bg-white/70 text-slate-700 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200"}`}
          >
            <span className="block text-sm font-bold">{domain.label}</span>
            <span className="mt-0.5 block text-xs opacity-75">{domain.fa}</span>
          </button>
        ))}
      </nav>
      <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{selectedDomain.label}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{selectedDomain.description}</p>
      </div>
      <label className="relative block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
        <input
          className="input-base pl-10"
          value={catalogQuery}
          onChange={(event) => setCatalogQuery(event.target.value)}
          placeholder="Search disease, histology or gene (e.g. colorectal, RCC, BRCA2, DPY19L2)…"
          aria-label="Search genomic diseases, cancers and genes"
        />
      </label>
      <p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
        {visibleCancers.length} {visibleCancers.length === 1 ? "disease record" : "disease records"} shown
      </p>
      {visibleCancers.length > 0 ? (
        <div className="grid gap-4">
          {visibleCancers.map((cancer)=><CancerCard key={cancer.id} cancer={cancer}/>)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
          <Dna size={24} className="mx-auto text-teal-600 dark:text-teal-400"/>
          <h3 className="mt-3 font-semibold text-slate-800 dark:text-slate-100">
            {domainHasDedicatedCatalogue ? "No matching genomic disease or gene found" : "Catalogue expansion required"}
          </h3>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {domainHasDedicatedCatalogue
              ? "Try another disease name, histology or gene symbol."
              : "This domain is now included in the navigation structure, but its disease and gene records have not yet been curated and added. No placeholder gene associations are being presented as real data."}
          </p>
        </div>
      )}
      <aside className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-200">
        <div className="flex items-center gap-2 font-bold"><ShieldCheck size={14}/> Scientific interpretation</div>
        <p className="mt-1">This is a research navigation catalogue, not a complete clinical gene panel. Germline predisposition, somatic driver status and biomarker relevance are distinct evidence contexts. A listed gene does not by itself establish pathogenicity, diagnosis, actionability or treatment eligibility; verify variant classification, transcript/build, tumour histology and current evidence.</p>
      </aside>
    </section>
  );
}

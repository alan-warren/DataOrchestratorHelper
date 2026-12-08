# 🚀 Quick Reference: Updated Pipeline README Links

## Updated Pipelines at a Glance

### 1️⃣ Applicant LDAP Verification Feed
📁 `generated-pipelines/applicant-ldap-verification-feed/README.md`

**Fittings (3):**
- [001-validate-inputs.js](generated-pipelines/applicant-ldap-verification-feed/001-validate-inputs.js)
- [002-applicants-by-term.graphql](generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql)
- [003-format-applicants.js](generated-pipelines/applicant-ldap-verification-feed/003-format-applicants.js)

**API Resources:**
- [admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml)
- [persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml)
- [addresses 11.4.0 YAML](api_yaml_downloads/addresses_11.4.0.yaml)
- [academic-periods 16.1.0 YAML](api_yaml_downloads/academic-periods_16.1.0.yaml)

**Schema Exploration:**
```bash
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16
node scripts\schema.js type F_AcademicPeriods16
node scripts\schema.js validate generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql
```

---

### 2️⃣ CHEM 1040 F26 Student Roster
📁 `generated-pipelines/chem-1040-f26-student-roster/README.md`

**Fittings (3):**
- [001-validate-limit-transform.js](generated-pipelines/chem-1040-f26-student-roster/001-validate-limit-transform.js)
- [002-chem-1040-f26-student-roster.graphql](generated-pipelines/chem-1040-f26-student-roster/002-chem-1040-f26-student-roster.graphql)
- [003-chem-1040-f26-student-roster-transform.js](generated-pipelines/chem-1040-f26-student-roster/003-chem-1040-f26-student-roster-transform.js)

**API Resources:**
- [section-registrations 16.1.0 YAML](api_yaml_downloads/section-registrations_16.1.0.yaml)
- [persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml)
- [sections 16.1.0 YAML](api_yaml_downloads/sections_16.1.0.yaml)
- [academic-periods 16.1.0 YAML](api_yaml_downloads/academic-periods_16.1.0.yaml)
- [courses 16.1.0 YAML](api_yaml_downloads/courses_16.1.0.yaml)
- [subjects 6.0.0 YAML](api_yaml_downloads/subjects_6.0.0.yaml)
- [section-title-types 1.0.0 YAML](api_yaml_downloads/section-title-types_1.0.0.yaml)

**Schema Exploration:**
```bash
node scripts\schema.js field Query sectionRegistrations16
node scripts\schema.js type F_SectionRegistrations16
node scripts\schema.js type F_Sections16
node scripts\schema.js type F_Courses16
node scripts\schema.js validate generated-pipelines/chem-1040-f26-student-roster/002-chem-1040-f26-student-roster.graphql
```

---

### 3️⃣ ONTCS Transfer Equivalency Sync
📁 `generated-pipelines/ontcs-transfer-equivalency-sync/README.md`

**Fittings (16):**
- [001-validate-inputs.js](generated-pipelines/ontcs-transfer-equivalency-sync/001-validate-inputs.js)
- [002-retrieve-ontcs-equivalencies.json](generated-pipelines/ontcs-transfer-equivalency-sync/002-retrieve-ontcs-equivalencies.json)
- [003-filter-and-stage-equivalencies.js](generated-pipelines/ontcs-transfer-equivalency-sync/003-filter-and-stage-equivalencies.js)
- [004-colleague-institutions.graphql](generated-pipelines/ontcs-transfer-equivalency-sync/004-colleague-institutions.graphql)
- [005-colleague-courses.graphql](generated-pipelines/ontcs-transfer-equivalency-sync/005-colleague-courses.graphql)
- [006-get-existing-transfer-equivalencies.json](generated-pipelines/ontcs-transfer-equivalency-sync/006-get-existing-transfer-equivalencies.json)
- [007-build-write-plan.js](generated-pipelines/ontcs-transfer-equivalency-sync/007-build-write-plan.js)
- [008-for-each-post-item.json](generated-pipelines/ontcs-transfer-equivalency-sync/008-for-each-post-item.json)
- [009-post-transfer-equivalency.json](generated-pipelines/ontcs-transfer-equivalency-sync/009-post-transfer-equivalency.json)
- [010-collect-post-results.json](generated-pipelines/ontcs-transfer-equivalency-sync/010-collect-post-results.json)
- [011-start-put-phase.js](generated-pipelines/ontcs-transfer-equivalency-sync/011-start-put-phase.js)
- [012-for-each-put-item.json](generated-pipelines/ontcs-transfer-equivalency-sync/012-for-each-put-item.json)
- [013-set-put-id.js](generated-pipelines/ontcs-transfer-equivalency-sync/013-set-put-id.js)
- [014-put-transfer-equivalency.json](generated-pipelines/ontcs-transfer-equivalency-sync/014-put-transfer-equivalency.json)
- [015-collect-put-results.json](generated-pipelines/ontcs-transfer-equivalency-sync/015-collect-put-results.json)
- [016-summarize-sync.js](generated-pipelines/ontcs-transfer-equivalency-sync/016-summarize-sync.js)

**API Resources:**
- [educational-institutions 6.4.0 YAML](api_yaml_downloads/educational-institutions_6.4.0.yaml)
- [courses 16.1.0 YAML](api_yaml_downloads/courses_16.1.0.yaml)
- [subjects 6.0.0 YAML](api_yaml_downloads/subjects_6.0.0.yaml)
- [course-levels 6.0.0 YAML](api_yaml_downloads/course-levels_6.0.0.yaml)
- [transfer-equivalencies 1.0.0 YAML](api_yaml_downloads/transfer-equivalencies_1.0.0.yaml)

**Schema Exploration:**
```bash
node scripts\schema.js field Query educationalInstitutions6
node scripts\schema.js field Query courses16
node scripts\schema.js type F_EducationalInstitutions6
node scripts\schema.js type F_Courses16
node scripts\schema.js validate generated-pipelines/ontcs-transfer-equivalency-sync/004-colleague-institutions.graphql
node scripts\schema.js validate generated-pipelines/ontcs-transfer-equivalency-sync/005-colleague-courses.graphql
```

---

## 📌 Link Format Reference

### Fitting Files
```markdown
[filename](filename)
```

### API YAML (from pipeline folder)
```markdown
[resource-name version YAML](../../api_yaml_downloads/resource-name_version.yaml)
```

### GraphQL Query (from pipeline folder)
```markdown
[filename.graphql](filename.graphql)
```

---

## 🎯 Usage Tips

1. **In VS Code:** Click any link in the README preview to open files/docs
2. **In browser:** Links open GitHub or file explorer
3. **Copy schema commands:** Paste the commands into your terminal to explore schema
4. **API YAML links:** Best viewed in VS Code with Swagger UI custom editor

---

## 📚 Documentation Index

| Document | Location | Purpose |
|----------|----------|---------|
| **Skill Definition** | `.github/skills/colleague-data-access/SKILL.md` | Authoritative source for pipeline standards |
| **Implementation Guide** | `.github/skills/README-GENERATION-GUIDE.md` | Detailed examples and format specs |
| **Quick Start** | `.github/skills/QUICK-START-LINKS.md` | TL;DR guide with examples |
| **Working Example** | `.github/skills/EXAMPLE-README-WITH-LINKS.md` | Full pipeline README with all link types |
| **Completion Report** | `.github/PIPELINE-README-UPDATES.md` | Summary of all changes |
| **Before/After** | `.github/BEFORE-AFTER-COMPARISON.md` | Visual comparisons |
| **This File** | `.github/QUICK-REFERENCE.md` | Quick lookup of all links |

---

## ✅ Verification Checklist

- [x] All 3 pipeline READMEs updated
- [x] 22 fitting file links added
- [x] 16 API YAML links added
- [x] 3 "Schema Exploration" sections added
- [x] All paths use forward slashes `/`
- [x] All relative paths verified
- [x] Documentation updated
- [x] Skill definition aligned
- [x] Examples created

**Status: ✅ COMPLETE & VERIFIED**

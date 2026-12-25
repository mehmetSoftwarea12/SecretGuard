<div align="right">🌐 <a href="README.tr.md">Türkçe</a></div>

<div align="center">

# 🛡️ SecretGuard

### Find exposed secrets and risky code — without sending your source to the cloud.

SecretGuard is a local-first desktop scanner that helps developers spot leaked credentials, sensitive configuration, and common security-risk patterns before they reach a repository.

[![GitHub stars](https://img.shields.io/github/stars/mehmetSoftwarea12/SecretGuard?style=for-the-badge&logo=github)](https://github.com/mehmetSoftwarea12/SecretGuard/stargazers)
![Local-first](https://img.shields.io/badge/privacy-local--first-0a8f6a?style=for-the-badge)
![Electron](https://img.shields.io/badge/desktop-Electron-47848f?style=for-the-badge&logo=electron)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript)

</div>

## See it in action

### Scan center

Choose files or a folder to inspect locally.

![SecretGuard scan center](docs/images/scanner-home.png)

### Live scan progress

Follow scan progress and findings as SecretGuard analyzes selected files.

![SecretGuard live scan progress](docs/images/scan-progress.png)

### Findings and code context

Review severity, recommendations, and code context. Sensitive sample values and local project identifiers in this screenshot have been redacted.

![SecretGuard findings view with sensitive details redacted](docs/images/scan-findings-redacted.png)

## Features

- **38+ detection rules** for API keys, access tokens, private keys, database URLs, hardcoded credentials, and risky code patterns.
- **Entropy analysis** using Shannon entropy to surface suspicious high-randomness values that do not match a known key format.
- **Broad source support** across JavaScript/TypeScript, Python, PHP, Java/Kotlin, C#, Go, Rust, Ruby, C/C++, Swift, Dart, SQL, shell, PowerShell, Terraform, YAML, JSON, XML, `.env`, and common configuration files.
- **Code X-Ray** with surrounding lines, severity, masked finding values, and remediation guidance.
- **Repository hygiene checks** that identify sensitive files not covered by `.gitignore`.
- **Practical actions** to open a finding in VS Code, add an ignore rule, or move a detected value into `.env.example`.
- **Markdown and JSON reports** for local review and record keeping.
- **Build exclusions** for dependencies, generated output, binary assets, and other non-source files.

## Privacy comes first

SecretGuard scans selected files on your computer. The Electron desktop app blocks outbound web requests; the scan engine does not need an account, API key, or cloud service.

**Review reports and screenshots before sharing them.** Markdown reports include the project name and directory path; findings include file names and line numbers. Detected values are masked in reports, but the in-app code view shows surrounding source context and may display sensitive material. Redact personal paths, credentials, customer data, and proprietary code before publishing any output.

## Get started

### Requirements

- Node.js 20 or newer
- npm

### Run the desktop app in development

```powershell
git clone https://github.com/mehmetSoftwarea12/SecretGuard.git
cd SecretGuard
npm install
npm run dev
```

### Run checks and build

```powershell
npm test
npm run lint
npm run build
```

Create a Windows desktop installer:

```powershell
npm run desktop:build
```

The installer is written to `release/`.

## Contributing

Bug reports and suggestions are welcome. No license is included yet, so please open an issue to discuss a change before submitting a pull request. Never include real credentials, personal data, or unredacted scan reports in issues; revoke and rotate any credential that may have been exposed.

## License

No license is included yet. A public repository is not automatically licensed for reuse; please choose a license before granting reuse or contribution rights.

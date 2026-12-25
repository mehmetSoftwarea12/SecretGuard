import type { RuleDefinition } from '../types/scanner';

export const IGNORED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  'dist',
  'dist-electron',
  'build',
  'release',
  '__pycache__',
  'target',
  '.next',
  '.nuxt',
  '.output',
  'coverage',
  '.venv',
  'venv',
  '.turbo',
  '.cache',
  'vendor',
  'bin',
  'obj',
]);

export const IGNORED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.svg',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp3',
  '.mp4',
  '.wav',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.bin',
  '.lock',
  '.xrm-ms',
  '.cat',
  '.class',
  '.jar',
  '.pyc',
]);

export function isIgnoredFileName(fileName: string): boolean {
  const normalized = fileName.toLowerCase();
  return (
    /^(?:license|notice)(?:[._-].*)?$/.test(normalized) ||
    /^changelog(?:\.[^.]+)?$/.test(normalized) ||
    /^thirdpartynotice(?:\.[^.]+)?$/.test(normalized)
  );
}

export const MAX_FILE_SIZE_BYTES = 1024 * 1024; // 1 MB safety cap for local text inspection

export function detectLanguageFromPath(relativePath: string): string {
  const norm = relativePath.replace(/\\/g, '/').toLowerCase();
  const base = norm.split('/').pop() ?? norm;

  if (base === 'dockerfile' || base.startsWith('dockerfile.')) return 'Docker';
  if (base === '.env' || base.startsWith('.env.')) return '.env';
  if (base === '.gitignore' || base === '.npmrc' || base === '.pypirc') return 'Config';

  const dotIdx = base.lastIndexOf('.');
  if (dotIdx < 0) return 'Diğer';
  const ext = base.slice(dotIdx);

  switch (ext) {
    case '.ts':
    case '.tsx':
      return 'TypeScript';
    case '.js':
    case '.jsx':
    case '.mjs':
    case '.cjs':
      return 'JavaScript';
    case '.vue':
    case '.svelte':
    case '.astro':
      return 'Web UI';
    case '.py':
    case '.pyw':
      return 'Python';
    case '.php':
    case '.phtml':
      return 'PHP';
    case '.java':
      return 'Java';
    case '.kt':
    case '.kts':
      return 'Kotlin';
    case '.cs':
      return 'C# / .NET';
    case '.go':
      return 'Go';
    case '.rs':
      return 'Rust';
    case '.rb':
    case '.erb':
      return 'Ruby';
    case '.c':
    case '.h':
      return 'C';
    case '.cpp':
    case '.cc':
    case '.cxx':
    case '.hpp':
      return 'C++';
    case '.swift':
      return 'Swift';
    case '.dart':
      return 'Dart';
    case '.sql':
      return 'SQL';
    case '.sh':
    case '.bash':
    case '.zsh':
      return 'Shell';
    case '.ps1':
      return 'PowerShell';
    case '.tf':
    case '.tfvars':
      return 'Terraform';
    case '.yml':
    case '.yaml':
      return 'YAML / IaC';
    case '.json':
      return 'JSON';
    case '.xml':
    case '.gradle':
    case '.properties':
    case '.toml':
    case '.ini':
    case '.conf':
      return 'Config';
    case '.html':
    case '.htm':
      return 'HTML';
    default:
      return 'Diğer';
  }
}

export const SECRET_RULES: RuleDefinition[] = [
  // ========================
  // 1. UNIVERSAL SECRETS & KEYS (ALL LANGUAGES)
  // ========================
  {
    id: 'google-gemini-key',
    name: 'Google AI / Gemini / Firebase API Anahtarı',
    category: 'ai-key',
    severity: 'critical',
    patternSource: String.raw`\b(AIza[0-9A-Za-z\-_]{35})\b`,
    patternFlags: 'g',
    minEntropy: 3.3,
    languages: ['Tüm Diller'],
    description: 'Google Cloud, Gemini AI veya Firebase istemci/sunucu API anahtarı tespit edildi.',
    recommendation: 'Anahtarı Google Cloud Console üzerinden iptal edin ve sunucu tarafında GEMINI_API_KEY çevre değişkenine taşıyın.',
  },
  {
    id: 'google-oauth-secret',
    name: 'Google OAuth İstemci Gizli Anahtarı',
    category: 'cloud-key',
    severity: 'critical',
    patternSource: String.raw`\b(GOCSPX-[0-9A-Za-z\-_]{20,})\b`,
    patternFlags: 'g',
    languages: ['Tüm Diller'],
    description: 'Google OAuth 2.0 Client Secret (GOCSPX-) kod içinde açık şekilde bulundu.',
    recommendation: 'Google Cloud Console Credentials üzerinden istemci sırrını yenileyin ve yalnızca backend ortamında tutun.',
  },
  {
    id: 'openai-api-key',
    name: 'OpenAI API Anahtarı',
    category: 'ai-key',
    severity: 'critical',
    patternSource: String.raw`\b(sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,})\b`,
    patternFlags: 'g',
    minEntropy: 3.4,
    languages: ['Tüm Diller'],
    description: 'OpenAI gizli API anahtarı (sk- / sk-proj-) kaynak kod içinde açık şekilde bulundu.',
    recommendation: 'Platform.openai.com üzerinden anahtarı rotate edin ve .env dosyasına taşıyın.',
  },
  {
    id: 'anthropic-api-key',
    name: 'Anthropic Claude API Anahtarı',
    category: 'ai-key',
    severity: 'critical',
    patternSource: String.raw`\b(sk-ant-(?:api03-)?[A-Za-z0-9_-]{20,})\b`,
    patternFlags: 'g',
    minEntropy: 3.4,
    languages: ['Tüm Diller'],
    description: 'Anthropic API anahtarı (sk-ant-) doğrudan kod tabanında yakalandı.',
    recommendation: 'Anthropic Console üzerinden anahtarı yenileyin ve ANTHROPIC_API_KEY çevre değişkeni kullanın.',
  },
  {
    id: 'ai-provider-tokens',
    name: 'Groq / HuggingFace / Replicate / Resend Anahtarı',
    category: 'ai-key',
    severity: 'critical',
    patternSource: String.raw`\b((?:gsk_|hf_|r8_|re_)[A-Za-z0-9_]{20,})\b`,
    patternFlags: 'g',
    minEntropy: 3.3,
    languages: ['Tüm Diller'],
    description: 'Üçüncü parti yapay zeka veya e-posta sağlayıcısına ait gizli API anahtarı saptandı.',
    recommendation: 'Anahtarı sağlayıcı panelinden iptal edin ve sunucu çevre değişkenine taşıyın.',
  },
  {
    id: 'github-pat',
    name: 'GitHub / GitLab Kişisel Erişim Belirteci',
    category: 'vcs-token',
    severity: 'critical',
    patternSource: String.raw`\b(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}|gh[ous]_[A-Za-z0-9]{30,}|glpat-[A-Za-z0-9_-]{20,})\b`,
    patternFlags: 'g',
    minEntropy: 3.3,
    languages: ['Tüm Diller'],
    description: 'GitHub veya GitLab kişisel erişim tokenı tespit edildi.',
    recommendation: 'İlgili geliştirici ayarlarından tokenı derhal iptal edin.',
  },
  {
    id: 'aws-access-key',
    name: 'AWS Access Key ID',
    category: 'cloud-key',
    severity: 'critical',
    patternSource: String.raw`\b((?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16})\b`,
    patternFlags: 'g',
    minEntropy: 3.0,
    languages: ['Tüm Diller'],
    description: 'Amazon Web Services IAM erişim anahtarı kimliği saptandı.',
    recommendation: 'AWS IAM üzerinden anahtarı devre dışı bırakın ve IAM Role / SSO kullanın.',
  },
  {
    id: 'stripe-live-key',
    name: 'Stripe API / Webhook Gizli Anahtarı',
    category: 'payment-key',
    severity: 'critical',
    patternSource: String.raw`\b((?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{20,}|whsec_[0-9a-zA-Z]{24,})\b`,
    patternFlags: 'g',
    minEntropy: 3.4,
    languages: ['Tüm Diller'],
    description: 'Stripe ödeme altyapısı gizli anahtarı veya webhook imzalama sırrı bulundu.',
    recommendation: 'Stripe Dashboard üzerinden anahtarı roll edin ve yalnızca backend ortamında saklayın.',
  },
  {
    id: 'webhook-chat-tokens',
    name: 'Slack / Discord / Telegram / SendGrid / NPM Tokenı',
    category: 'webhook-token',
    severity: 'critical',
    patternSource: String.raw`((?:xox[baprs]-[0-9A-Za-z-]{10,}|https://hooks\.slack\.com/services/[A-Za-z0-9/_-]+|https://discord(?:app)?\.com/api/webhooks/\d+/[A-Za-z0-9_-]+|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}|npm_[A-Za-z0-9]{20,}|\b\d{8,11}:[A-Za-z0-9_-]{35}\b))`,
    patternFlags: 'g',
    languages: ['Tüm Diller'],
    description: 'Mesajlaşma botu, webhook adresi, e-posta veya paket yöneticisi gizli belirteci saptandı.',
    recommendation: 'Webhook URL ve bot tokenını yenileyin, yalnızca güvenli sunucu sırlarında tutun.',
  },
  {
    id: 'database-connection-uri',
    name: 'Parola İçeren Veritabanı Bağlantı Adresi (URI)',
    category: 'db-uri',
    severity: 'critical',
    patternSource: String.raw`((?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|mariadb|redis|rediss|amqp):\/\/[^:\s"'\`<>]+:[^@\s"'\`<>]+@[^\s"'\`<>]+)`,
    patternFlags: 'gi',
    languages: ['Tüm Diller'],
    description: 'Kullanıcı adı ve parolası açık yazılmış veritabanı bağlantı adresi tespit edildi.',
    recommendation: 'Veritabanı parolasını değiştirin ve bağlantı dizesini DATABASE_URL çevre değişkenine taşıyın.',
  },
  {
    id: 'firebase-service-account',
    name: 'Firebase Service Account / Özel Anahtar JSON',
    category: 'cloud-key',
    severity: 'critical',
    patternSource: String.raw`("private_key"\s*:\s*"-----BEGIN PRIVATE KEY-----[^"]+")`,
    patternFlags: 'g',
    languages: ['JSON', 'Tüm Diller'],
    description: 'Firebase Admin SDK veya GCP Service Account özel anahtar bloğu tespit edildi.',
    recommendation: 'Bu JSON dosyasını depodan kaldırın ve GOOGLE_APPLICATION_CREDENTIALS ile dışarıdan bağlayın.',
  },
  {
    id: 'pem-private-key',
    name: 'PEM Özel Kriptografik Anahtar',
    category: 'private-key',
    severity: 'critical',
    patternSource: String.raw`(-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----)`,
    patternFlags: 'g',
    languages: ['Tüm Diller'],
    description: 'Sunucu veya SSH özel anahtar başlığı (PRIVATE KEY) tespit edildi.',
    recommendation: 'Özel anahtarları kod deposuna kesinlikle dahil etmeyin; anahtarı yeniden üretin.',
  },
  {
    id: 'hardcoded-jwt-bearer',
    name: 'Sabit Kodlanmış JWT veya Bearer/Basic Yetkilendirme',
    category: 'generic-secret',
    severity: 'high',
    patternSource: String.raw`(\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b|(?:Bearer|Basic)\s+[A-Za-z0-9\-._~+/]{16,}={0,2})`,
    patternFlags: 'g',
    minEntropy: 3.2,
    languages: ['Tüm Diller'],
    description: 'Kaynak kod içinde sabit yazılmış JWT oturum belirteci veya HTTP Authorization kimliği bulundu.',
    recommendation: 'Statik belirteçleri koddan temizleyin ve çalışma zamanında dinamik oturum/token üretin.',
  },
  {
    id: 'generic-secret-assignment',
    name: 'Sabit Kodlanmış API_KEY / SECRET / PASSWORD / TOKEN',
    category: 'generic-secret',
    severity: 'high',
    patternSource: String.raw`\b([A-Za-z0-9_]*(?:API_KEY|APIKEY|SECRET_KEY|CLIENT_SECRET|APP_SECRET|PRIVATE_KEY|ACCESS_TOKEN|AUTH_TOKEN|JWT_SECRET|SESSION_SECRET|COOKIE_SECRET|ENCRYPTION_KEY|WEBHOOK_SECRET|SERVICE_ROLE_KEY|DB_PASSWORD|DB_PASS|PASSWORD|PASSWD|SECRET|TOKEN|CREDENTIALS?)[A-Za-z0-9_]*)\b\s*[:=]\s*["'\x60]([^"'\x60\r\n]{6,})["'\x60]`,
    patternFlags: 'gi',
    languages: ['Tüm Diller'],
    description: 'Hassas değişken adına doğrudan atanmış sabit gizli metin veya parola tespit edildi.',
    recommendation: 'Değeri .env.example şablonuna taşıyın ve çalışma zamanında ortam değişkeninden okuyun.',
  },
  {
    id: 'env-assignment-high-entropy',
    name: '.env Dosyasında Açık Anahtar veya Parola Ataması',
    category: 'env-exposure',
    severity: 'high',
    patternSource: String.raw`^\s*([A-Z][A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|PASS|PWD|CREDENTIAL|AUTH|DSN|URI|URL)[A-Z0-9_]*)\s*=\s*["']?([^\s#"'\r\n]{6,})["']?`,
    patternFlags: 'gm',
    languages: ['.env', 'Config'],
    description: '.env dosyası içinde gerçek kimlik bilgisi, parola veya gizli anahtar bulundu.',
    recommendation: 'Bu dosyanın .gitignore içinde olduğundan emin olun ve şablon değerleri .env.example içinde tutun.',
  },

  // ========================
  // 2. CROSS-LANGUAGE & JS/TS VULNERABILITIES
  // ========================
  {
    id: 'code-vuln-sqli',
    name: 'SQL Enjeksiyonu Riski (Dinamik Sorgu Birleştirme)',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.php', '.java', '.kt', '.cs', '.go', '.rb', '.rs'],
    languages: ['JS/TS', 'Python', 'PHP', 'Java', 'C#', 'Go', 'Ruby', 'Rust'],
    patternSource: String.raw`(\.(?:query|execute|exec|raw|where|find_by_sql)\s*\(\s*(?:\`[^\`]*\$\{[^}]+\}[^\`]*\`|f["'][^"']*(?:SELECT|INSERT|UPDATE|DELETE)[^"']*\{[^}]+\}|["'][^"']*(?:SELECT|INSERT|UPDATE|DELETE)[^"']*["']\s*[+.]))`,
    patternFlags: 'gi',
    description: 'SQL sorgusu içine kullanıcı verisi şablon dizgisi veya birleştirme ile doğrudan ekleniyor.',
    recommendation: 'Parametreli sorgular (prepared statements: $1, ?, :param) veya ORM bağlama yöntemlerini kullanın.',
  },
  {
    id: 'code-vuln-eval',
    name: 'Dinamik Kod Çalıştırma Zafiyeti (eval / exec / Function)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.php', '.rb'],
    languages: ['JS/TS', 'Python', 'PHP', 'Ruby'],
    patternSource: String.raw`\b(eval\s*\(|new\s+Function\s*\(|vm\.runInContext\s*\()`,
    patternFlags: 'g',
    description: 'Çalışma zamanında keyfi kod çalıştırabilen eval veya dinamik kod yürütücü çağrısı tespit edildi.',
    recommendation: 'eval() yerine güvenli JSON ayrıştırma veya açık tanımlı işlev eşlemeleri kullanın.',
  },
  {
    id: 'code-vuln-cmd-exec',
    name: 'Komut Enjeksiyonu Riski (Shell / Process Exec)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'],
    languages: ['JavaScript', 'TypeScript'],
    patternSource: String.raw`\b((?:exec|execSync)\s*\(\s*(?:\`[^\`]*\$\{[^}]+\}[^\`]*\`|[a-zA-Z0-9_.]+\s*\+))`,
    patternFlags: 'g',
    description: 'Node.js kabuk komutu çalıştıran exec çağrısında dinamik dize birleştirme tespit edildi.',
    recommendation: 'Kabuk yorumlayıcısını atlamak için argüman dizisiyle execFile() veya spawn(..., { shell: false }) kullanın.',
  },
  {
    id: 'code-vuln-xss',
    name: 'XSS Zafiyeti Riski (DOM HTML Enjeksiyonu)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte', '.html', '.htm'],
    languages: ['JS/TS', 'Vue', 'Svelte', 'HTML'],
    patternSource: String.raw`(dangerouslySetInnerHTML\s*=|v-html\s*=|\{@html\b|\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\()`,
    patternFlags: 'g',
    description: 'Doğrulanmamış HTML enjeksiyonuna (XSS) kapı açabilecek doğrudan DOM yazımı tespit edildi.',
    recommendation: 'Düz metin için textContent kullanın; HTML gerekliyse DOMPurify gibi bir kütüphane ile temizleyin.',
  },
  {
    id: 'code-vuln-tls-bypass',
    name: 'TLS/SSL Sertifika Doğrulaması Devre Dışı',
    category: 'code-vuln',
    severity: 'high',
    languages: ['Tüm Diller'],
    patternSource: String.raw`(rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0["']?|verify\s*=\s*False|InsecureSkipVerify\s*:\s*true|danger_accept_invalid_certs\s*\(\s*true\s*\)|CURLOPT_SSL_VERIFYPEER\s*,\s*(?:false|0))`,
    patternFlags: 'g',
    description: 'HTTPS/TLS sertifika doğrulaması kapatılmış; Ortadaki Adam (MITM) saldırılarına açık durum.',
    recommendation: 'Üretim veya geliştirme kodunda TLS sertifika doğrulamasını her zaman açık bırakın.',
  },
  {
    id: 'code-vuln-cors-weak-crypto',
    name: 'Zayıf Kriptografi (MD5/SHA1) veya Açık CORS (*)',
    category: 'code-vuln',
    severity: 'medium',
    languages: ['Tüm Diller'],
    patternSource: String.raw`(createHash\s*\(\s*["'](?:md5|sha1)["']\s*\)|Access-Control-Allow-Origin["']?\s*[:,]\s*["']\*["'])`,
    patternFlags: 'gi',
    description: 'Kırılabilir özet algoritması (MD5/SHA1) veya tüm kökenlere açık CORS politikası saptandı.',
    recommendation: 'Parola/imza için SHA-256/bcrypt/argon2 kullanın; CORS izinlerini belirli alan adlarıyla sınırlayın.',
  },

  // ========================
  // 3. PYTHON VULNERABILITIES
  // ========================
  {
    id: 'python-deserialization',
    name: 'Python Güvensiz Deserializasyon (pickle / yaml.load)',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.py', '.pyw'],
    languages: ['Python'],
    patternSource: String.raw`\b(pickle\.loads?\s*\(|cPickle\.loads?\s*\(|marshal\.loads?\s*\(|yaml\.load\s*\([^)]*\))`,
    patternFlags: 'g',
    description: 'Güvenilmeyen veride uzaktan kod çalıştırmaya (RCE) yol açabilen pickle/yaml.load kullanımı saptandı.',
    recommendation: 'JSON kullanın veya PyYAML için mutlaka yaml.safe_load() çağırın.',
  },
  {
    id: 'python-command-injection',
    name: 'Python Komut Enjeksiyonu (os.system / shell=True)',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.py', '.pyw'],
    languages: ['Python'],
    patternSource: String.raw`\b(os\.system\s*\(|os\.popen\s*\(|subprocess\.(?:run|Popen|call|check_output)\s*\([^)]*shell\s*=\s*True)`,
    patternFlags: 'g',
    description: 'Python içinde kabuk yorumlayıcısı üzerinden komut çalıştırma (shell=True / os.system) tespit edildi.',
    recommendation: 'Argümanları liste olarak geçip shell=False kullanın.',
  },
  {
    id: 'python-debug-weak-hash',
    name: 'Python DEBUG=True veya Zayıf Hash (MD5/SHA1)',
    category: 'code-vuln',
    severity: 'medium',
    extensions: ['.py', '.pyw'],
    languages: ['Python'],
    patternSource: String.raw`(\bDEBUG\s*=\s*True\b|hashlib\.(?:md5|sha1)\s*\()`,
    patternFlags: 'g',
    description: 'Üretimde hata ayıklama modu açık bırakılmış veya kırılabilir MD5/SHA1 hash fonksiyonu kullanılmış.',
    recommendation: 'DEBUG değerini ortam değişkeninden okuyun; parolalar için argon2/bcrypt veya SHA-256 kullanın.',
  },

  // ========================
  // 4. PHP VULNERABILITIES
  // ========================
  {
    id: 'php-rce-deserialization',
    name: 'PHP Uzaktan Kod / Komut Çalıştırma veya unserialize()',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.php', '.phtml'],
    languages: ['PHP'],
    patternSource: String.raw`\b(shell_exec\s*\(|passthru\s*\(|proc_open\s*\(|system\s*\(|unserialize\s*\(|include(?:_once)?\s*\(\s*\$_(?:GET|POST|REQUEST)|require(?:_once)?\s*\(\s*\$_(?:GET|POST|REQUEST))`,
    patternFlags: 'g',
    description: 'PHP kodunda RCE, Object Injection (unserialize) veya dosya dahil etme (LFI/RFI) zafiyeti tespit edildi.',
    recommendation: 'unserialize() yerine json_decode() kullanın; kullanıcı girdilerini dosya yollarına ve kabuk komutlarına geçirmeyin.',
  },
  {
    id: 'php-sqli-xss',
    name: 'PHP Doğrudan $_GET/$_POST SQL veya XSS Riski',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.php', '.phtml'],
    languages: ['PHP'],
    patternSource: String.raw`((?:mysqli?_query|->query)\s*\([^)]*\$_(?:GET|POST|REQUEST)|echo\s+\$_(?:GET|POST|REQUEST)\b)`,
    patternFlags: 'gi',
    description: 'Temizlenmemiş HTTP girdisi doğrudan SQL sorgusuna veya HTML çıktısına yazılıyor.',
    recommendation: 'SQL için PDO prepared statements, HTML çıktısı için htmlspecialchars() kullanın.',
  },

  // ========================
  // 5. JAVA / KOTLIN VULNERABILITIES
  // ========================
  {
    id: 'java-rce-deserialization',
    name: 'Java/Kotlin Komut Çalıştırma veya Güvensiz ObjectInputStream',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.java', '.kt', '.kts'],
    languages: ['Java', 'Kotlin'],
    patternSource: String.raw`(Runtime\.getRuntime\(\)\.exec\s*\(|new\s+ObjectInputStream\s*\(|\.readObject\s*\(|TrustAllCerts|ALLOW_ALL_HOSTNAME_VERIFIER|setHostnameVerifier\s*\([^)]*true)`,
    patternFlags: 'g',
    description: 'Java/Kotlin kodunda deserializasyon RCE, komut çalıştırma veya SSL sertifika atlatma tespit edildi.',
    recommendation: 'ObjectInputStream yerine JSON kullanın; ProcessBuilder argümanlarını doğrulayın ve SSL doğrulamasını kapatmayın.',
  },
  {
    id: 'java-sqli-weak-crypto',
    name: 'Java/Kotlin SQL Birleştirme veya Zayıf Kripto (MD5/DES/ECB)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.java', '.kt', '.kts'],
    languages: ['Java', 'Kotlin'],
    patternSource: String.raw`(createStatement\s*\(\s*\)|executeQuery\s*\([^)]*\+|MessageDigest\.getInstance\s*\(\s*"(?:MD5|SHA-1)"\s*\)|Cipher\.getInstance\s*\(\s*"(?:DES|AES/ECB))`,
    patternFlags: 'g',
    description: 'Parametresiz SQL Statement birleştirme veya güvensiz DES/ECB/MD5 algoritması tespit edildi.',
    recommendation: 'PreparedStatement kullanın; şifrelemede AES/GCM/NoPadding tercih edin.',
  },

  // ========================
  // 6. C# / .NET VULNERABILITIES
  // ========================
  {
    id: 'csharp-deserialization-sqli',
    name: 'C#/.NET Güvensiz BinaryFormatter, SQLi veya TLS Atlatma',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.cs'],
    languages: ['C# / .NET'],
    patternSource: String.raw`(\bBinaryFormatter\b|\bNetDataContractSerializer\b|\bLosFormatter\b|ServerCertificateValidationCallback\s*[\+=][^;\n]*true|new\s+SqlCommand\s*\([^)]*(?:\$@"|\$"|\+))`,
    patternFlags: 'g',
    description: '.NET kodunda kritik deserializasyon zafiyeti, SQL enjeksiyonu veya TLS sertifika atlatma tespit edildi.',
    recommendation: 'System.Text.Json kullanın, SqlCommand parametrelerini SqlParameter ile bağlayın.',
  },
  {
    id: 'csharp-process-weak-crypto',
    name: 'C#/.NET Process.Start veya Zayıf Kriptografi (MD5/SHA1/ECB)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.cs'],
    languages: ['C# / .NET'],
    patternSource: String.raw`(Process\.Start\s*\(|MD5\.Create\s*\(|SHA1\.Create\s*\(|DES\.Create\s*\(|CipherMode\.ECB)`,
    patternFlags: 'g',
    description: 'Dış işlem başlatma veya kırılabilir kriptografik özet/ECB modu tespit edildi.',
    recommendation: 'SHA256 / AES-GCM kullanın; Process.Start argümanlarında kullanıcı girdisini engelleyin.',
  },

  // ========================
  // 7. GO & RUST VULNERABILITIES
  // ========================
  {
    id: 'go-security-vulns',
    name: 'Go SQL Enjeksiyonu, Kabuk Çalıştırma veya template.HTML XSS',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.go'],
    languages: ['Go'],
    patternSource: String.raw`(exec\.Command\s*\(\s*"(?:sh|bash)"\s*,\s*"-c"|template\.HTML\s*\(|\.(?:Query|Exec)\s*\(\s*fmt\.Sprintf\s*\(|crypto/(?:md5|sha1))`,
    patternFlags: 'g',
    description: 'Go kodunda kabuk komut enjeksiyonu, HTML kaçış atlatma, SQL biçimlendirme veya zayıf hash tespit edildi.',
    recommendation: 'Parametreli SQL sorguları ($1/?), doğrudan binary argümanları ve html/template otomatik kaçışını kullanın.',
  },
  {
    id: 'rust-unsafe-sqli',
    name: 'Rust unsafe Bloğu veya Dinamik SQL Biçimlendirme',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.rs'],
    languages: ['Rust'],
    patternSource: String.raw`(\bunsafe\s*\{|std::mem::transmute\b|sqlx::query\s*\(\s*&?\s*format!\s*\(|Command::new\s*\(\s*"(?:sh|bash)"\s*\))`,
    patternFlags: 'g',
    description: 'Rust bellek güvenliği dışı (unsafe/transmute), format! SQL enjeksiyonu veya kabuk çalıştırma kalıbı saptandı.',
    recommendation: 'Mümkün olduğunca güvenli Rust soyutlamaları ve sqlx::query! parametreli makrolarını kullanın.',
  },

  // ========================
  // 8. RUBY & C/C++ VULNERABILITIES
  // ========================
  {
    id: 'ruby-security-vulns',
    name: 'Ruby/Rails Deserializasyon (Marshal/YAML), SQLi veya html_safe XSS',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.rb', '.erb'],
    languages: ['Ruby'],
    patternSource: String.raw`(Marshal\.load\s*\(|YAML\.load\s*\(|\.html_safe\b|\.(?:where|find_by_sql)\s*\(\s*"[^"]*#\{)`,
    patternFlags: 'g',
    description: 'Ruby kodunda güvensiz deserializasyon, Rails SQL interpolasyonu veya XSS zafiyeti tespit edildi.',
    recommendation: 'YAML.safe_load kullanın; ActiveRecord sorgularında ? yer tutucularını tercih edin.',
  },
  {
    id: 'c-cpp-memory-overflow',
    name: 'C/C++ Tampon Taşması (Buffer Overflow) veya Format String Riski',
    category: 'code-vuln',
    severity: 'critical',
    extensions: ['.c', '.cpp', '.cc', '.cxx', '.h', '.hpp'],
    languages: ['C', 'C++'],
    patternSource: String.raw`\b(strcpy\s*\(|strcat\s*\(|sprintf\s*\(|vsprintf\s*\(|gets\s*\(|system\s*\(|popen\s*\()`,
    patternFlags: 'g',
    description: 'Sınır kontrolü yapmayan C/C++ bellek kopyalama (strcpy/gets/sprintf) veya system() çağrısı tespit edildi.',
    recommendation: 'Sınır kontrollü strncpy / snprintf / std::string alternatiflerini kullanın.',
  },

  // ========================
  // 9. SHELL / DOCKER / KUBERNETES / TERRAFORM / IAC
  // ========================
  {
    id: 'shell-remote-pipe-exec',
    name: 'Shell/PowerShell Doğrulanmamış Uzak Betik veya chmod 777',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.sh', '.bash', '.zsh', '.ps1'],
    languages: ['Shell', 'PowerShell'],
    patternSource: String.raw`((?:curl|wget)\s+[^\n|]+\|\s*(?:sh|bash)\b|Invoke-Expression\b|\bchmod\s+777\b)`,
    patternFlags: 'gi',
    description: 'İnternetten indirilen betiği doğrulamadan çalıştırma veya herkese açık 777 dosya izni tespit edildi.',
    recommendation: 'Betikleri indirip SHA-256 doğrulamasından sonra çalıştırın; en az ayrıcalık ilkesi (chmod 750/640) uygulayın.',
  },
  {
    id: 'iac-docker-k8s-privilege',
    name: 'Docker / Kubernetes / Terraform Aşırı Yetki (root / privileged / 0.0.0.0/0)',
    category: 'code-vuln',
    severity: 'high',
    extensions: ['.yml', '.yaml', '.tf', '.tfvars', ''],
    languages: ['Docker', 'YAML / IaC', 'Terraform'],
    patternSource: String.raw`(^\s*USER\s+root\b|privileged\s*:\s*true|allowPrivilegeEscalation\s*:\s*true|hostNetwork\s*:\s*true|0\.0\.0\.0/0)`,
    patternFlags: 'gm',
    description: 'Konteyner root kullanıcısı, ayrıcalıklı pod modu veya tüm internete (0.0.0.0/0) açık güvenlik grubu kuralı saptandı.',
    recommendation: 'Non-root kullanıcı tanımlayın, privileged/hostNetwork bayraklarını kapatın ve CIDR aralıklarını daraltın.',
  },

  // ========================
  // 10. PATHS & PRIVATE NETWORKS (ALL LANGUAGES)
  // ========================
  {
    id: 'hardcoded-local-path',
    name: 'Sabit Kodlanmış Yerel Dosya Yolu',
    category: 'local-path',
    severity: 'medium',
    languages: ['Tüm Diller'],
    patternSource: String.raw`(["'\x60]?(?:[A-Za-z]:\\Users\\[^\s"'\x60;]+|/Users/[A-Za-z0-9._-]+/[^\s"'\x60;]+|/home/[A-Za-z0-9._-]+/[^\s"'\x60;]+)["'\x60]?)`,
    patternFlags: 'g',
    description: 'Geliştirici makinesine ait mutlak yerel kullanıcı dizini yolu saptandı.',
    recommendation: 'Taşınabilirlik ve bilgi sızıntısını önlemek için göreceli yollar veya yapılandırma kullanın.',
  },
  {
    id: 'private-ip-address',
    name: 'Sabit Kodlanmış Özel Ağ IP Adresi',
    category: 'private-ip',
    severity: 'medium',
    languages: ['Tüm Diller'],
    patternSource: String.raw`\b((?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3})\b`,
    patternFlags: 'g',
    description: 'İç ağ (RFC 1918) IP adresi doğrudan kaynak koda yazılmış.',
    recommendation: 'Sunucu adreslerini yapılandırma veya çevre değişkeni (HOST / INTERNAL_API_URL) olarak tanımlayın.',
  },
];

export const PLACEHOLDER_HINTS = [
  'your_api_key',
  'your-api-key',
  'my_gemini_api_key',
  'replace_me',
  'changeme',
  'placeholder',
  'your_secret_here',
  'your_token_here',
  'dummy_secret',
  'xxxx',
  '00000000',
  '<your',
  '${',
  'process.env.',
  'import.meta.env.',
];

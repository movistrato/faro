const fs = require("fs");
const path = require("path");

const messagesDir = path.join(__dirname, "../messages");

// Translations per language
const translations = {
  en: {
    MobileAuth: { connecting: "Connecting to Google..." },
    MobileAuthComplete: {
      success_title: "Login successful!",
      success_close: "You can close this tab.",
      loading: "Login successful, you can close this tab.",
    },
    DesktopAuth: { authenticating: "Authenticating in the app..." },
  },
  pt: {
    MobileAuth: { connecting: "A conectar com a Google..." },
    MobileAuthComplete: {
      success_title: "Login feito com sucesso!",
      success_close: "Pode fechar esta aba.",
      loading: "Login feito com sucesso, pode fechar esta aba.",
    },
    DesktopAuth: { authenticating: "A autenticar na aplicação..." },
  },
  ar: {
    MobileAuth: { connecting: "جارٍ الاتصال بـ Google..." },
    MobileAuthComplete: {
      success_title: "تم تسجيل الدخول بنجاح!",
      success_close: "يمكنك إغلاق هذه التبويب.",
      loading: "تم تسجيل الدخول بنجاح، يمكنك إغلاق هذه التبويب.",
    },
    DesktopAuth: { authenticating: "جارٍ المصادقة في التطبيق..." },
  },
  de: {
    MobileAuth: { connecting: "Verbindung mit Google wird hergestellt..." },
    MobileAuthComplete: {
      success_title: "Anmeldung erfolgreich!",
      success_close: "Du kannst diesen Tab schließen.",
      loading: "Anmeldung erfolgreich, du kannst diesen Tab schließen.",
    },
    DesktopAuth: { authenticating: "Authentifizierung in der App..." },
  },
  es: {
    MobileAuth: { connecting: "Conectando con Google..." },
    MobileAuthComplete: {
      success_title: "¡Inicio de sesión exitoso!",
      success_close: "Puedes cerrar esta pestaña.",
      loading: "Inicio de sesión exitoso, puedes cerrar esta pestaña.",
    },
    DesktopAuth: { authenticating: "Autenticando en la aplicación..." },
  },
  fr: {
    MobileAuth: { connecting: "Connexion à Google en cours..." },
    MobileAuthComplete: {
      success_title: "Connexion réussie !",
      success_close: "Vous pouvez fermer cet onglet.",
      loading: "Connexion réussie, vous pouvez fermer cet onglet.",
    },
    DesktopAuth: { authenticating: "Authentification dans l'application..." },
  },
  hi: {
    MobileAuth: { connecting: "Google से कनेक्ट हो रहे हैं..." },
    MobileAuthComplete: {
      success_title: "लॉगिन सफल रहा!",
      success_close: "आप यह टैब बंद कर सकते हैं।",
      loading: "लॉगिन सफल रहा, आप यह टैब बंद कर सकते हैं।",
    },
    DesktopAuth: { authenticating: "ऐप में प्रमाणीकरण हो रहा है..." },
  },
  it: {
    MobileAuth: { connecting: "Connessione a Google in corso..." },
    MobileAuthComplete: {
      success_title: "Accesso effettuato con successo!",
      success_close: "Puoi chiudere questa scheda.",
      loading: "Accesso effettuato con successo, puoi chiudere questa scheda.",
    },
    DesktopAuth: { authenticating: "Autenticazione nell'app in corso..." },
  },
  ja: {
    MobileAuth: { connecting: "Googleに接続中..." },
    MobileAuthComplete: {
      success_title: "ログイン成功！",
      success_close: "このタブを閉じることができます。",
      loading: "ログイン成功！このタブを閉じることができます。",
    },
    DesktopAuth: { authenticating: "アプリで認証中..." },
  },
  uk: {
    MobileAuth: { connecting: "Підключення до Google..." },
    MobileAuthComplete: {
      success_title: "Вхід успішний!",
      success_close: "Ви можете закрити цю вкладку.",
      loading: "Вхід успішний, ви можете закрити цю вкладку.",
    },
    DesktopAuth: { authenticating: "Автентифікація в додатку..." },
  },
};

const langs = Object.keys(translations);

for (const lang of langs) {
  const filePath = path.join(messagesDir, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`Skipping ${lang}.json — file not found`);
    continue;
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  const keys = translations[lang];

  let changed = false;
  for (const [namespace, values] of Object.entries(keys)) {
    if (!data[namespace]) {
      data[namespace] = values;
      changed = true;
      console.log(`[${lang}] Added namespace: ${namespace}`);
    } else {
      for (const [key, value] of Object.entries(values)) {
        if (!data[namespace][key]) {
          data[namespace][key] = value;
          changed = true;
          console.log(`[${lang}] Added key: ${namespace}.${key}`);
        } else {
          console.log(`[${lang}] Already exists, skipping: ${namespace}.${key}`);
        }
      }
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    console.log(`[${lang}] File updated.`);
  }
}

console.log("\nDone! All languages updated.");

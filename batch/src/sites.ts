export interface OfficialSite {
  brand: string;
  domain: string;
  urls: string[];
}

export const OFFICIAL_SITES: OfficialSite[] = [
  {
    brand: "Google",
    domain: "google.com",
    urls: [
      "https://www.google.com/",
      "https://google.com/",
      "https://www.google.co.jp/",
      "https://support.google.com/",
      "https://maps.google.com/",
      "https://mail.google.com/",
      "https://drive.google.com/",
      "https://photos.google.com/",
      "https://news.google.com/",
      "https://translate.google.com/",
      "https://play.google.com/",
      "https://store.google.com/",
      "https://blog.google/",
      "https://about.google/",
      "https://policies.google.com/",
      "https://policies.google.com/privacy",
      "https://policies.google.com/terms",
      "https://accounts.google.com/",
      "https://developers.google.com/",
      "https://cloud.google.com/",
      "https://workspace.google.com/",
    ],
  },
  {
    brand: "YouTube",
    domain: "youtube.com",
    urls: [
      "https://www.youtube.com/",
      "https://m.youtube.com/",
      "https://studio.youtube.com/",
      "https://music.youtube.com/",
      "https://tv.youtube.com/",
      "https://about.youtube/",
    ],
  },
  {
    brand: "Amazon.co.jp",
    domain: "amazon.co.jp",
    urls: [
      "https://www.amazon.co.jp/",
      "https://www.amazon.co.jp/gp/bestsellers/",
      "https://www.amazon.co.jp/gp/help/customer/display.html",
      "https://www.amazon.co.jp/gp/cart/view.html",
      "https://www.amazon.co.jp/gp/video/storefront",
    ],
  },
  {
    brand: "Amazon",
    domain: "amazon.com",
    urls: [
      "https://www.amazon.com/",
      "https://aws.amazon.com/",
      "https://www.amazon.com/gp/bestsellers/",
    ],
  },
  {
    brand: "Yahoo! JAPAN",
    domain: "yahoo.co.jp",
    urls: [
      "https://www.yahoo.co.jp/",
      "https://news.yahoo.co.jp/",
      "https://shopping.yahoo.co.jp/",
      "https://sports.yahoo.co.jp/",
      "https://weather.yahoo.co.jp/",
      "https://finance.yahoo.co.jp/",
      "https://travel.yahoo.co.jp/",
      "https://search.yahoo.co.jp/",
    ],
  },
  {
    brand: "Yahoo",
    domain: "yahoo.com",
    urls: [
      "https://www.yahoo.com/",
      "https://news.yahoo.com/",
      "https://finance.yahoo.com/",
    ],
  },
  {
    brand: "Apple",
    domain: "apple.com",
    urls: [
      "https://www.apple.com/",
      "https://www.apple.com/jp/",
      "https://www.apple.com/jp/iphone/",
      "https://www.apple.com/jp/mac/",
      "https://www.apple.com/jp/ipad/",
      "https://www.apple.com/jp/watch/",
      "https://www.apple.com/jp/airpods/",
      "https://support.apple.com/ja-jp",
      "https://developer.apple.com/",
      "https://www.apple.com/legal/",
      "https://www.apple.com/jp/legal/",
    ],
  },
  {
    brand: "Microsoft",
    domain: "microsoft.com",
    urls: [
      "https://www.microsoft.com/ja-jp/",
      "https://www.microsoft.com/en-us/",
      "https://www.microsoft.com/ja-jp/microsoft-365",
      "https://www.microsoft.com/ja-jp/windows/",
      "https://www.xbox.com/ja-JP/",
      "https://support.microsoft.com/ja-jp",
      "https://learn.microsoft.com/ja-jp/",
      "https://azure.microsoft.com/ja-jp/",
      "https://privacy.microsoft.com/ja-jp",
    ],
  },
  {
    brand: "GitHub",
    domain: "github.com",
    urls: [
      "https://github.com/",
      "https://github.com/features",
      "https://github.com/pricing",
      "https://github.com/about",
      "https://github.com/explore",
      "https://docs.github.com/ja",
      "https://gist.github.com/",
      "https://github.com/login",
      "https://github.com/site/terms",
      "https://github.com/site/privacy",
      "https://github.com/security",
      "https://github.com/marketplace",
    ],
  },
  {
    brand: "Wikipedia",
    domain: "wikipedia.org",
    urls: [
      "https://www.wikipedia.org/",
      "https://ja.wikipedia.org/",
      "https://en.wikipedia.org/",
      "https://de.wikipedia.org/",
      "https://fr.wikipedia.org/",
      "https://es.wikipedia.org/",
      "https://it.wikipedia.org/",
      "https://zh.wikipedia.org/",
      "https://ko.wikipedia.org/",
      "https://commons.wikimedia.org/",
      "https://meta.wikimedia.org/",
      "https://ja.m.wikipedia.org/",
      "https://foundation.wikimedia.org/",
      "https://donate.wikimedia.org/",
    ],
  },
  {
    brand: "X",
    domain: "x.com",
    urls: [
      "https://x.com/",
      "https://help.x.com/",
      "https://x.com/i/flow/login",
    ],
  },
  {
    brand: "Twitter",
    domain: "twitter.com",
    urls: ["https://twitter.com/", "https://about.twitter.com/"],
  },
  {
    brand: "Facebook",
    domain: "facebook.com",
    urls: ["https://www.facebook.com/", "https://about.meta.com/ja-jp/"],
  },
  {
    brand: "Instagram",
    domain: "instagram.com",
    urls: ["https://www.instagram.com/"],
  },
  {
    brand: "Threads",
    domain: "threads.net",
    urls: ["https://www.threads.net/"],
  },
  {
    brand: "WhatsApp",
    domain: "whatsapp.com",
    urls: ["https://www.whatsapp.com/"],
  },
  {
    brand: "LinkedIn",
    domain: "linkedin.com",
    urls: [
      "https://www.linkedin.com/",
      "https://www.linkedin.com/login",
      "https://www.linkedin.com/help/linkedin/",
    ],
  },
  {
    brand: "TikTok",
    domain: "tiktok.com",
    urls: [
      "https://www.tiktok.com/",
      "https://www.tiktok.com/ja-JP/",
      "https://newsroom.tiktok.com/",
    ],
  },
  {
    brand: "Netflix",
    domain: "netflix.com",
    urls: [
      "https://www.netflix.com/jp/",
      "https://www.netflix.com/",
      "https://help.netflix.com/ja/",
    ],
  },
  {
    brand: "Spotify",
    domain: "spotify.com",
    urls: [
      "https://www.spotify.com/jp/",
      "https://open.spotify.com/",
      "https://support.spotify.com/jp/",
    ],
  },
  {
    brand: "Discord",
    domain: "discord.com",
    urls: [
      "https://discord.com/",
      "https://discord.com/login",
      "https://support.discord.com/",
    ],
  },
  {
    brand: "Slack",
    domain: "slack.com",
    urls: ["https://slack.com/intl/ja-jp/", "https://slack.com/help"],
  },
  {
    brand: "Zoom",
    domain: "zoom.us",
    urls: [
      "https://zoom.us/",
      "https://zoom.us/ja/",
      "https://support.zoom.us/",
    ],
  },
  {
    brand: "Dropbox",
    domain: "dropbox.com",
    urls: ["https://www.dropbox.com/", "https://help.dropbox.com/"],
  },
  {
    brand: "Adobe",
    domain: "adobe.com",
    urls: [
      "https://www.adobe.com/jp/",
      "https://www.adobe.com/",
      "https://helpx.adobe.com/jp/",
    ],
  },
  {
    brand: "PayPal",
    domain: "paypal.com",
    urls: [
      "https://www.paypal.com/jp/",
      "https://www.paypal.com/",
      "https://www.paypal.com/jp/cshelp/",
    ],
  },
  {
    brand: "楽天",
    domain: "rakuten.co.jp",
    urls: [
      "https://www.rakuten.co.jp/",
      "https://item.rakuten.co.jp/",
      "https://travel.rakuten.co.jp/",
      "https://www.rakuten-card.co.jp/",
      "https://www.rakuten-bank.co.jp/",
      "https://www.rakuten.co.jp/help/",
    ],
  },
  {
    brand: "メルカリ",
    domain: "mercari.com",
    urls: [
      "https://jp.mercari.com/",
      "https://www.mercari.com/",
      "https://help.jp.mercari.com/",
    ],
  },
  {
    brand: "LINE",
    domain: "line.me",
    urls: [
      "https://line.me/ja/",
      "https://line.me/",
      "https://help.line.me/",
    ],
  },
  {
    brand: "note",
    domain: "note.com",
    urls: ["https://note.com/"],
  },
  {
    brand: "クックパッド",
    domain: "cookpad.com",
    urls: [
      "https://cookpad.com/jp",
      "https://cookpad.com/",
      "https://cookpad.com/help",
    ],
  },
  {
    brand: "任天堂",
    domain: "nintendo.co.jp",
    urls: [
      "https://www.nintendo.co.jp/",
      "https://www.nintendo.com/ja-jp/",
      "https://support.nintendo.com/jp/",
    ],
  },
  {
    brand: "ソニー",
    domain: "sony.jp",
    urls: [
      "https://www.sony.jp/",
      "https://www.sony.com/ja/",
      "https://www.sony.jp/support/",
    ],
  },
  {
    brand: "トヨタ",
    domain: "toyota.jp",
    urls: [
      "https://toyota.jp/",
      "https://global.toyota/jp/",
      "https://toyota.jp/dealer/",
    ],
  },
  {
    brand: "ホンダ",
    domain: "honda.co.jp",
    urls: ["https://www.honda.co.jp/", "https://www.honda.co.jp/dealer/"],
  },
  {
    brand: "三菱UFJ銀行",
    domain: "mufg.jp",
    urls: ["https://www.mufg.jp/"],
  },
  {
    brand: "三井住友銀行",
    domain: "smbc.co.jp",
    urls: ["https://www.smbc.co.jp/"],
  },
  {
    brand: "みずほ銀行",
    domain: "mizuhobank.co.jp",
    urls: ["https://www.mizuhobank.co.jp/"],
  },
  {
    brand: "日本郵政",
    domain: "japanpost.jp",
    urls: ["https://www.japanpost.jp/"],
  },
  {
    brand: "NTTドコモ",
    domain: "docomo.ne.jp",
    urls: ["https://www.docomo.ne.jp/"],
  },
  {
    brand: "ソフトバンク",
    domain: "softbank.jp",
    urls: ["https://www.softbank.jp/"],
  },
  {
    brand: "KDDI",
    domain: "kddi.com",
    urls: ["https://www.kddi.com/"],
  },
  {
    brand: "au",
    domain: "au.com",
    urls: ["https://www.au.com/"],
  },
  {
    brand: "Cloudflare",
    domain: "cloudflare.com",
    urls: [
      "https://www.cloudflare.com/ja-jp/",
      "https://developers.cloudflare.com/",
      "https://www.cloudflare.com/plans/",
    ],
  },
  {
    brand: "OpenAI",
    domain: "openai.com",
    urls: [
      "https://openai.com/",
      "https://openai.com/about/",
      "https://openai.com/research/",
    ],
  },
  {
    brand: "ChatGPT",
    domain: "chatgpt.com",
    urls: ["https://chatgpt.com/"],
  },
  {
    brand: "Anthropic",
    domain: "anthropic.com",
    urls: ["https://www.anthropic.com/"],
  },
  {
    brand: "Mozilla",
    domain: "mozilla.org",
    urls: [
      "https://www.mozilla.org/ja/",
      "https://www.mozilla.org/",
      "https://www.mozilla.org/ja/about/",
    ],
  },
  {
    brand: "Firefox",
    domain: "firefox.com",
    urls: ["https://www.firefox.com/ja/", "https://www.firefox.com/"],
  },
  {
    brand: "DuckDuckGo",
    domain: "duckduckgo.com",
    urls: ["https://duckduckgo.com/"],
  },
  {
    brand: "Bing",
    domain: "bing.com",
    urls: ["https://www.bing.com/"],
  },
  {
    brand: "Reddit",
    domain: "reddit.com",
    urls: ["https://www.reddit.com/"],
  },
  {
    brand: "Pinterest",
    domain: "pinterest.com",
    urls: ["https://www.pinterest.com/"],
  },
  {
    brand: "Pinterest Japan",
    domain: "pinterest.jp",
    urls: ["https://www.pinterest.jp/"],
  },
  {
    brand: "Tumblr",
    domain: "tumblr.com",
    urls: ["https://www.tumblr.com/"],
  },
  {
    brand: "Twitch",
    domain: "twitch.tv",
    urls: ["https://www.twitch.tv/"],
  },
  {
    brand: "Vimeo",
    domain: "vimeo.com",
    urls: ["https://vimeo.com/"],
  },
  {
    brand: "SoundCloud",
    domain: "soundcloud.com",
    urls: ["https://soundcloud.com/"],
  },
  {
    brand: "Airbnb",
    domain: "airbnb.com",
    urls: ["https://www.airbnb.com/"],
  },
  {
    brand: "Airbnb Japan",
    domain: "airbnb.jp",
    urls: ["https://www.airbnb.jp/"],
  },
  {
    brand: "Booking.com",
    domain: "booking.com",
    urls: ["https://www.booking.com/"],
  },
  {
    brand: "Expedia",
    domain: "expedia.co.jp",
    urls: ["https://www.expedia.co.jp/"],
  },
  {
    brand: "Tripadvisor",
    domain: "tripadvisor.com",
    urls: ["https://www.tripadvisor.jp/", "https://www.tripadvisor.com/"],
  },
  {
    brand: "Uber",
    domain: "uber.com",
    urls: ["https://www.uber.com/jp/ja/"],
  },
  {
    brand: "スターバックス",
    domain: "starbucks.co.jp",
    urls: ["https://www.starbucks.co.jp/"],
  },
  {
    brand: "スターバックス",
    domain: "starbucks.com",
    urls: ["https://www.starbucks.com/"],
  },
  {
    brand: "マクドナルド",
    domain: "mcdonalds.co.jp",
    urls: ["https://www.mcdonalds.co.jp/"],
  },
  {
    brand: "Nike",
    domain: "nike.com",
    urls: ["https://www.nike.com/jp/"],
  },
  {
    brand: "Adidas",
    domain: "adidas.co.jp",
    urls: ["https://www.adidas.co.jp/"],
  },
  {
    brand: "IKEA",
    domain: "ikea.com",
    urls: ["https://www.ikea.com/jp/ja/"],
  },
  {
    brand: "ユニクロ",
    domain: "uniqlo.com",
    urls: ["https://www.uniqlo.com/jp/"],
  },
  {
    brand: "無印良品",
    domain: "muji.com",
    urls: ["https://www.muji.com/jp/"],
  },
  {
    brand: "ニトリ",
    domain: "nitori-net.jp",
    urls: ["https://www.nitori-net.jp/"],
  },
  {
    brand: "Indeed",
    domain: "indeed.com",
    urls: ["https://jp.indeed.com/", "https://www.indeed.com/"],
  },
  {
    brand: "Coursera",
    domain: "coursera.org",
    urls: ["https://www.coursera.org/"],
  },
  {
    brand: "Udemy",
    domain: "udemy.com",
    urls: ["https://www.udemy.com/ja/"],
  },
  {
    brand: "Etsy",
    domain: "etsy.com",
    urls: ["https://www.etsy.com/"],
  },
  {
    brand: "eBay",
    domain: "ebay.com",
    urls: ["https://www.ebay.com/"],
  },
  {
    brand: "Salesforce",
    domain: "salesforce.com",
    urls: ["https://www.salesforce.com/jp/"],
  },
  {
    brand: "Oracle",
    domain: "oracle.com",
    urls: ["https://www.oracle.com/jp/"],
  },
  {
    brand: "IBM",
    domain: "ibm.com",
    urls: ["https://www.ibm.com/jp-ja"],
  },
  {
    brand: "Intel",
    domain: "intel.co.jp",
    urls: ["https://www.intel.co.jp/"],
  },
  {
    brand: "NVIDIA",
    domain: "nvidia.com",
    urls: ["https://www.nvidia.com/ja-jp/"],
  },
  {
    brand: "Samsung",
    domain: "samsung.com",
    urls: ["https://www.samsung.com/jp/"],
  },
  {
    brand: "Hulu",
    domain: "hulu.jp",
    urls: ["https://www.hulu.jp/"],
  },
  {
    brand: "Disney+",
    domain: "disneyplus.com",
    urls: ["https://www.disneyplus.com/ja-jp"],
  },
  {
    brand: "Proton",
    domain: "proton.me",
    urls: ["https://proton.me/"],
  },
  {
    brand: "Signal",
    domain: "signal.org",
    urls: ["https://signal.org/"],
  },
  {
    brand: "Telegram",
    domain: "telegram.org",
    urls: ["https://telegram.org/"],
  },
  {
    brand: "Python",
    domain: "python.org",
    urls: [
      "https://www.python.org/",
      "https://docs.python.org/ja/3/",
      "https://pypi.org/",
    ],
  },
  {
    brand: "Node.js",
    domain: "nodejs.org",
    urls: ["https://nodejs.org/ja", "https://nodejs.org/en"],
  },
  {
    brand: "React",
    domain: "react.dev",
    urls: ["https://react.dev/", "https://react.dev/learn"],
  },
  {
    brand: "TypeScript",
    domain: "typescriptlang.org",
    urls: ["https://www.typescriptlang.org/", "https://www.typescriptlang.org/docs/"],
  },
  {
    brand: "MDN",
    domain: "developer.mozilla.org",
    urls: [
      "https://developer.mozilla.org/ja/",
      "https://developer.mozilla.org/en-US/",
    ],
  },
  {
    brand: "MySQL",
    domain: "mysql.com",
    urls: ["https://www.mysql.com/", "https://dev.mysql.com/doc/"],
  },
  {
    brand: "Docker",
    domain: "docker.com",
    urls: ["https://www.docker.com/", "https://docs.docker.com/"],
  },
  {
    brand: "Linux Kernel",
    domain: "kernel.org",
    urls: ["https://www.kernel.org/"],
  },
  {
    brand: "Canva",
    domain: "canva.com",
    urls: ["https://www.canva.com/"],
  },
  {
    brand: "Notion",
    domain: "notion.so",
    urls: ["https://www.notion.so/"],
  },
  {
    brand: "Figma",
    domain: "figma.com",
    urls: ["https://www.figma.com/"],
  },
  {
    brand: "Qiita",
    domain: "qiita.com",
    urls: ["https://qiita.com/", "https://qiita.com/about"],
  },
  {
    brand: "Zenn",
    domain: "zenn.dev",
    urls: ["https://zenn.dev/"],
  },
  {
    brand: "NHK",
    domain: "nhk.or.jp",
    urls: ["https://www3.nhk.or.jp/", "https://www.nhk.or.jp/"],
  },
  {
    brand: "気象庁",
    domain: "jma.go.jp",
    urls: ["https://www.jma.go.jp/"],
  },
  {
    brand: "首相官邸",
    domain: "kantei.go.jp",
    urls: ["https://www.kantei.go.jp/"],
  },
  {
    brand: "デジタル庁",
    domain: "digital.go.jp",
    urls: ["https://www.digital.go.jp/"],
  },
  {
    brand: "JR東日本",
    domain: "jreast.co.jp",
    urls: ["https://www.jreast.co.jp/"],
  },
  {
    brand: "東京メトロ",
    domain: "tokyometro.jp",
    urls: ["https://www.tokyometro.jp/"],
  },
  {
    brand: "日本航空",
    domain: "jal.co.jp",
    urls: ["https://www.jal.co.jp/"],
  },
  {
    brand: "全日空",
    domain: "ana.co.jp",
    urls: ["https://www.ana.co.jp/"],
  },
  {
    brand: "PayPay",
    domain: "paypay.ne.jp",
    urls: ["https://www.paypay.ne.jp/"],
  },
  {
    brand: "Let's Encrypt",
    domain: "letsencrypt.org",
    urls: ["https://letsencrypt.org/ja/", "https://letsencrypt.org/"],
  },
  {
    brand: "IANA",
    domain: "iana.org",
    urls: ["https://www.iana.org/"],
  },
  {
    brand: "ICANN",
    domain: "icann.org",
    urls: ["https://www.icann.org/"],
  },
  {
    brand: "W3C",
    domain: "w3.org",
    urls: ["https://www.w3.org/"],
  },
];

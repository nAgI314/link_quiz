import { mulberry32, shuffle } from "./random";
import { OFFICIAL_SITES } from "./sites";
import type { CorrectCandidate } from "./types";

const WIKI_ARTICLES = [
  "Japan",
  "Tokyo",
  "Kyoto",
  "Osaka",
  "Mount_Fuji",
  "Cherry_blossom",
  "Sushi",
  "Ramen",
  "Anime",
  "Manga",
  "Video_game",
  "Music",
  "Film",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Astronomy",
  "Computer_science",
  "Programming_language",
  "Python_(programming_language)",
  "JavaScript",
  "TypeScript",
  "React_(software)",
  "Node.js",
  "MySQL",
  "Linux",
  "Windows_11",
  "MacOS",
  "Android_(operating_system)",
  "IOS",
  "Cloud_computing",
  "Cryptocurrency",
  "Bitcoin",
  "Coffee",
  "Tea",
  "Baseball",
  "Tennis",
  "Golf",
  "Olympic_Games",
  "FIFA_World_Cup",
  "NASA",
  "Moon",
  "Mars",
  "Earth",
  "Sun",
  "Pacific_Ocean",
  "Mount_Everest",
  "Amazon_rainforest",
  "Tokyo_Tower",
  "Tokyo_Skytree",
  "Shinkansen",
  "Nintendo_Switch",
  "PlayStation_5",
  "IPhone",
  "Toyota",
  "Honda",
  "Sony",
  "Uniqlo",
  "Mercari",
  "Rakuten",
  "Nikkei_225",
  "Bank_of_Japan",
  "Japanese_yen",
  "Japanese_language",
  "Japanese_cuisine",
  "Kimono",
  "Sumo",
  "Judo",
  "Karate",
  "Origami",
  "Hiroshima",
  "Nagasaki",
  "Okinawa_Prefecture",
  "Hokkaido",
  "Sapporo",
  "Nagoya",
  "Fukuoka",
  "Yokohama",
  "Kobe",
  "Nara",
  "Himeji_Castle",
  "Itsukushima_Shrine",
  "Studio_Ghibli",
  "Hayao_Miyazaki",
  "Akira_Kurosawa",
  "One_Piece",
  "Naruto",
  "Dragon_Ball",
  "Pokémon",
  "Super_Mario",
  "The_Legend_of_Zelda",
  "Animal_Crossing",
  "Splatoon",
  "Minecraft",
  "Fortnite",
  "Google_Chrome",
  "Firefox",
  "Safari_(web_browser)",
  "Edge_(web_browser)",
  "HTTP_cookie",
  "HTTPS",
  "Domain_name_system",
  "URL",
  "Unicode",
  "UTF-8",
  "QR_code",
  "Smartphone",
  "Social_media",
  "Netflix",
  "Spotify",
  "Instagram",
  "TikTok",
  "Discord",
  "Slack_(software)",
  "Dropbox",
  "PayPal",
  "Adobe_Inc.",
  "OpenAI",
  "ChatGPT",
  "Cloudflare",
  "Mozilla",
  "Reddit",
  "Pinterest",
  "Twitch",
  "Airbnb",
  "Booking.com",
  "Uber",
  "Starbucks",
  "McDonald's",
  "Nike,_Inc.",
  "Adidas",
  "IKEA",
  "Coursera",
  "Udemy",
  "Etsy",
  "EBay",
  "Salesforce",
  "Oracle_Corporation",
  "IBM",
  "Intel",
  "Nvidia",
  "Samsung_Electronics",
  "Hulu",
  "Disney+",
  "Proton_Mail",
  "Signal_(software)",
  "Telegram_(software)",
];

const SEARCH_TERMS = [
  "天気",
  "ニュース",
  "レシピ",
  "旅行",
  "音楽",
  "映画",
  "スポーツ",
  "株価",
  "辞書",
  "翻訳",
  "地図",
  "求人",
  "通販",
  "本",
  "ゲーム",
  "英語",
  "プログラミング",
  "投資",
  "防災",
  "観光",
  "カメラ",
  "家電",
  "靴",
  "腕時計",
  "コーヒー",
  "ラーメン",
  "寿司",
  "温泉",
  "ホテル",
  "新幹線",
  "航空券",
  "銀行",
  "保険",
  "引っ越し",
  "不動産",
  "中古車",
  "花火",
  "祭り",
  "神社",
  "美術館",
];

interface SearchSite {
  brand: string;
  domain: string;
  template: string;
}

const SEARCH_SITES: SearchSite[] = [
  {
    brand: "Google",
    domain: "google.com",
    template: "https://www.google.com/search?q=",
  },
  {
    brand: "Google",
    domain: "google.com",
    template: "https://www.google.co.jp/search?q=",
  },
  {
    brand: "Bing",
    domain: "bing.com",
    template: "https://www.bing.com/search?q=",
  },
  {
    brand: "YouTube",
    domain: "youtube.com",
    template: "https://www.youtube.com/results?search_query=",
  },
  {
    brand: "Amazon.co.jp",
    domain: "amazon.co.jp",
    template: "https://www.amazon.co.jp/s?k=",
  },
  {
    brand: "Yahoo! JAPAN",
    domain: "yahoo.co.jp",
    template: "https://search.yahoo.co.jp/search?p=",
  },
  {
    brand: "DuckDuckGo",
    domain: "duckduckgo.com",
    template: "https://duckduckgo.com/?q=",
  },
  {
    brand: "Wikipedia",
    domain: "wikipedia.org",
    template: "https://ja.wikipedia.org/w/index.php?search=",
  },
  {
    brand: "GitHub",
    domain: "github.com",
    template: "https://github.com/search?q=",
  },
];

function hostOf(url: string): string {
  return new URL(url).host;
}

function correctReason(brand: string, url: string): string {
  return `「${hostOf(url)}」は${brand}の公式サイトのURLです。ドメインの綴りに誤りはありません。`;
}

function buildSeed(): CorrectCandidate[] {
  const candidates = new Map<string, CorrectCandidate>();

  for (const site of OFFICIAL_SITES) {
    for (const url of site.urls) {
      if (candidates.has(url)) {
        continue;
      }
      candidates.set(url, {
        url,
        is_safe: true,
        difficulty: 1,
        category: "correct",
        reason: correctReason(site.brand, url),
        source_domain: site.domain,
        generation_pattern: "official",
        brand: site.brand,
      });
    }
  }

  for (const article of WIKI_ARTICLES) {
    const url = `https://en.wikipedia.org/wiki/${article}`;
    if (candidates.has(url)) {
      continue;
    }
    candidates.set(url, {
      url,
      is_safe: true,
      difficulty: 1,
      category: "correct",
      reason: correctReason("Wikipedia", url),
      source_domain: "wikipedia.org",
      generation_pattern: "official_article",
      brand: "Wikipedia",
    });
  }

  for (const site of SEARCH_SITES) {
    for (const term of SEARCH_TERMS) {
      const url = `${site.template}${encodeURIComponent(term)}`;
      if (candidates.has(url)) {
        continue;
      }
      candidates.set(url, {
        url,
        is_safe: true,
        difficulty: 1,
        category: "correct",
        reason: correctReason(site.brand, url),
        source_domain: site.domain,
        generation_pattern: "official_search",
        brand: site.brand,
      });
    }
  }

  return shuffle([...candidates.values()], mulberry32(20261202));
}

export function buildCorrectCandidates(): CorrectCandidate[] {
  return buildSeed();
}

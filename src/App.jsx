import React, { useState, useEffect, useRef } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
} from "firebase/firestore";
import {
  Megaphone,
  Map,
  Users,
  Clock,
  Bell,
  User,
  Navigation,
  Sun,
  Sparkles,
  Send,
  Lock,
  ChevronRight,
  ChevronDown,
  RefreshCw,
} from "lucide-react";

// --- Firebase Configuration ---
const firebaseConfig = {
  apiKey: "AIzaSyD9K2qMeG945RYUex1Vnm5Y3Rr6m_RKV5k",
  authDomain: "sdj-2026.firebaseapp.com",
  projectId: "sdj-2026",
  storageBucket: "sdj-2026.firebasestorage.app",
  messagingSenderId: "891908102742",
  appId: "1:891908102742:web:c6c49b1ccff61b2418b9f7",
  measurementId: "G-EWEQTJFG2B",
};
const appId = "sdj2026_family_trip_hub";
const apiKey = "AIzaSyDgwh7PJYh0LWuuhw4ltFaxwW6NUO53ErQ";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Gemini API Configuration ---

const callGemini = async (prompt, systemInstruction = "") => {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
        }),
      }
    );
    const data = await response.json();
    return (
      data.candidates?.[0]?.content?.parts?.[0]?.text || "AI 思考中斷，請重試。"
    );
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "連線錯誤，無法取得 AI 回覆。";
  }
};

// --- Colors & Theme ---
const THEME = {
  primary: "bg-teal-600",
  primaryLight: "bg-teal-50",
  secondary: "bg-orange-500",
  text: "text-slate-800",
  background: "bg-slate-50",
};

// --- Detailed Itinerary Data ---
const FULL_ITINERARY = [
  {
    day: 1,
    date: "2月3日 (二)",
    title: "抵達仙台 & 移動日",
    location: "仙台 → 山形",
    events: [
      {
        time: "14:25",
        title: "第一組 抵達仙台機場",
        type: "meeting",
        desc: "與司機會合。前往草莓園或 KeroKero 之杜。",
      },
      {
        time: "15:00",
        title: "草莓園吃到飽 / 市區活動",
        type: "food",
        desc: "推薦：山元いちご農園 (最後入園15:30) 或 機場附近咖啡廳小逛。",
      },
      {
        time: "16:00",
        title: "第二組 抵達仙台機場",
        type: "meeting",
        desc: "全員大會合！第一組返回機場接人。",
      },
      {
        time: "16:20",
        title: "前往山形市區",
        type: "transport",
        desc: "車程約 1 小時。這段路可以補眠。",
      },
      {
        time: "17:30",
        title: "抵達山形飯店 & 超市補給",
        type: "hotel",
        desc: "Check-in 放行李。附近的超市約 19:00 關門，要買消夜請早。",
      },
      {
        time: "19:00",
        title: "晚餐：山形名物",
        type: "food",
        desc: "推薦：登起波牛(米澤牛燒肉/壽喜燒)、平田牧場(炸豬排)、栄屋本店(冷拉麵)。",
      },
      {
        time: "21:00",
        title: "住宿：山形站前大和 ROYNET",
        type: "rest",
        desc: "好好休息，明天要早起看樹冰！",
      },
    ],
  },
  {
    day: 2,
    date: "2月4日 (三)",
    title: "藏王樹冰 & 銀山溫泉",
    location: "山形 → 銀山",
    events: [
      {
        time: "07:20",
        title: "飯店出發",
        type: "transport",
        desc: "前往藏王纜車站 (車程約30分)。早餐可吃摩斯或松屋。",
      },
      {
        time: "08:30",
        title: "【藏王樹冰】賞雪怪",
        type: "activity",
        desc: "搭乘纜車上山，欣賞壯觀的雪怪 (Ice Monster)。山頂極冷，請務必保暖！可在山頂咖啡廳喝熱飲。",
      },
      {
        time: "12:00",
        title: "山形午餐",
        type: "food",
        desc: "返回市區用餐。推薦：蕎麥麵、拉麵或炸豬排。",
      },
      {
        time: "13:20",
        title: "甜點名店：腰掛庵",
        type: "food",
        desc: "Tabelog 百名店！必吃招牌「蕎麥糰子」與「蕨餅」。口感軟糯超人氣。",
      },
      {
        time: "14:20",
        title: "【山寺立石寺】雪景參拜",
        type: "activity",
        desc: "需登 1,015 階石梯。雪中的山寺如水墨畫般絕美。注意階梯溼滑，建議穿防滑鞋或裝冰爪。",
      },
      {
        time: "15:30",
        title: "前往銀山溫泉",
        type: "transport",
        desc: "車程約 80 分鐘。進入大正浪漫的童話世界。",
      },
      {
        time: "17:00",
        title: "【銀山溫泉】散策 & 晚餐",
        type: "highlight",
        desc: "換上飯店浴衣，漫步溫泉街，欣賞煤氣燈亮起的魔幻時刻。記得拍照！",
      },
      {
        time: "住宿",
        title: "銀山溫泉 銀山莊",
        type: "hotel",
        desc: "享受傳統日式溫泉旅館，徹底放鬆。",
      },
    ],
  },
  {
    day: 3,
    date: "2月5日 (四)",
    title: "松島海岸 & 採草莓",
    location: "銀山 → 松島 → 秋保",
    events: [
      {
        time: "08:30",
        title: "銀山溫泉 退房出發",
        type: "transport",
        desc: "再見銀山！前往日本三景之一的松島。",
      },
      {
        time: "10:30",
        title: "【松島灣】遊船 & 牡蠣",
        type: "activity",
        desc: "搭乘遊覽船欣賞海灣島嶼，參觀五大堂。午餐必吃新鮮牡蠣！",
      },
      {
        time: "12:25",
        title: "【塩竈神社】海上守護",
        type: "activity",
        desc: "擁有 202 階石階的能量景點，祈求航海安全與安產。",
      },
      {
        time: "13:00",
        title: "【浦霞酒造】清酒試飲",
        type: "shopping",
        desc: "宮城縣代表性酒造。可試飲並購買限定清酒與酒粕甜點。",
      },
      {
        time: "14:30",
        title: "JR Fruit Park 採草莓",
        type: "food",
        desc: "仙台荒濱的觀光果園。享受現採草莓的樂趣，也有時尚的咖啡廳甜點。",
      },
      {
        time: "16:15",
        title: "【秋保大瀑布】(可選)",
        type: "activity",
        desc: "若時間允許，可順道欣賞落差 55 公尺的壯觀瀑布 (可能有冰瀑)。",
      },
      {
        time: "17:15",
        title: "入住：秋保溫泉 Hotel 瑞鳳",
        type: "hotel",
        desc: "超人氣溫泉飯店！晚餐是豪華自助餐，有甜點塔和現烤牛舌。",
      },
    ],
  },
  {
    day: 4,
    date: "2月6日 (五)",
    title: "藏王狐狸村 & 購物",
    location: "秋保 → 藏王 → 仙台",
    events: [
      {
        time: "08:30",
        title: "飯店退房出發",
        type: "transport",
        desc: "前往藏王狐狸村 (車程約1小時)。",
      },
      {
        time: "09:30",
        title: "🦊【藏王狐狸村】",
        type: "highlight",
        desc: "與上百隻狐狸近距離接觸！冬天的狐狸毛最蓬鬆可愛。注意：不要伸手摸狐狸，手機要拿好。",
      },
      {
        time: "11:40",
        title: "午餐：Noodle shop Arakawa",
        type: "food",
        desc: "鴨肉/雞肉系的超人氣拉麵店 (百名店)。推薦特製中華 Soba。",
      },
      {
        time: "12:50",
        title: "【金蛇水神社】財運",
        type: "activity",
        desc: "以金運聞名的神社，蛇紋石很有名。推薦購買「金蛇御守」。",
      },
      {
        time: "14:20",
        title: "【三井 Outlet 仙台港】",
        type: "shopping",
        desc: "大肆購物時間！有摩天輪。可在此買「萩之月」、「喜久福」等伴手禮。",
      },
      {
        time: "17:00",
        title: "晚餐：仙台必吃牛舌",
        type: "food",
        desc: "推薦：閣 (口感脆彈)、司 (炭火香氣)、仔虎 (高級燒肉)。",
      },
      {
        time: "住宿",
        title: "三井花園飯店 仙台",
        type: "hotel",
        desc: "市中心方便購物。連住兩晚。",
      },
    ],
  },
  {
    day: 5,
    date: "2月7日 (六)",
    title: "仙台市區自由行",
    location: "仙台一整天",
    events: [
      {
        time: "08:00",
        title: "【仙台朝市】在地早餐",
        type: "food",
        desc: "感受在地氣氛。推薦：朝市海鮮丼、現做炸魚餅、可樂餅。",
      },
      {
        time: "10:00",
        title: "市區百貨大採購",
        type: "shopping",
        desc: "S-PAL、Loft、藤崎百貨、一番町商店街。藥妝、電器、服飾一次買齊。",
      },
      {
        time: "14:00",
        title: "下午茶 / 收心祈福",
        type: "rest",
        desc: "找間定禪寺通的咖啡廳休息，或去昨天沒逛完的神社。",
      },
      {
        time: "17:00",
        title: "晚餐：自由探索",
        type: "food",
        desc: "最後一晚，吃想吃的！沒吃到的牛舌名店再去排一次，或嘗試毛豆奶昔。",
      },
      {
        time: "住宿",
        title: "三井花園飯店 仙台",
        type: "hotel",
        desc: "整理行李，明天要回國了。",
      },
    ],
  },
  {
    day: 6,
    date: "2月8日 (日)",
    title: "最後採買 & 返台",
    location: "仙台 → 溫暖的家",
    events: [
      {
        time: "08:30",
        title: "早餐 & 最後衝刺",
        type: "shopping",
        desc: "Loft 或地下街最後補貨。",
      },
      {
        time: "11:30",
        title: "午餐：牛舌「閣」",
        type: "food",
        desc: "離開前再吃一次美味牛舌套餐，畫下完美句點。",
      },
      {
        time: "12:45",
        title: "A組：前往機場",
        type: "transport",
        desc: "16:15 起飛。12:45 回飯店拿行李 -> 空港快線 -> 13:25 抵達機場。",
      },
      {
        time: "14:50",
        title: "B組：前往機場",
        type: "transport",
        desc: "17:25 起飛。可以多逛一下。14:50 回飯店拿行李 -> 空港快線 -> 15:15 抵達機場。",
      },
      {
        time: "16:15",
        title: "✈️ A組 起飛",
        type: "flight",
        desc: "平安回家。",
      },
      {
        time: "17:25",
        title: "✈️ B組 起飛",
        type: "flight",
        desc: "平安回家。",
      },
    ],
  },
];

// --- Components ---

const NotificationToast = ({ message, onClose }) => {
  useEffect(() => {
    const audio = new Audio(
      "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3"
    );
    audio.play().catch((e) => console.log("Audio play failed", e));
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div className="fixed top-4 left-4 right-4 z-50 animate-bounce">
      <div className="bg-red-500 text-white p-4 rounded-xl shadow-2xl flex items-center justify-between border-2 border-white">
        <div className="flex items-center gap-3">
          <Bell className="w-8 h-8 animate-pulse" />
          <div>
            <p className="font-bold text-lg">導遊廣播！</p>
            <p className="text-sm">{message.text}</p>
            <p className="text-xs opacity-75 mt-1">
              發送者: {message.senderName}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="bg-red-700 p-2 rounded-full">
          OK
        </button>
      </div>
    </div>
  );
};

// --- Main App ---

export default function FamilyTripHub() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [role, setRole] = useState("member");
  const [adminCode, setAdminCode] = useState("");
  const [hasJoined, setHasJoined] = useState(false);
  const [view, setView] = useState("itinerary");
  const [itineraryViewMode, setItineraryViewMode] = useState("daily");
  const [selectedDay, setSelectedDay] = useState(1);
  const [notifications, setNotifications] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  const [broadcastText, setBroadcastText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const latestNotificationIdRef = useRef(null);
  const [expandedDay, setExpandedDay] = useState(null);

  // 1. Authentication
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== "undefined" &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error("Auth failed", e);
        try {
          await signInAnonymously(auth);
        } catch (anonErr) {
          console.error(anonErr);
        }
      } finally {
        // Auth initialization attempt done (success or fail)
        // We let onAuthStateChanged handle the final state update
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        setConnectionError(false);
        const savedName = localStorage.getItem(`trip_name_${u.uid}`);
        const savedRole = localStorage.getItem(`trip_role_${u.uid}`);
        if (savedName) {
          setUserName(savedName);
          setHasJoined(true);
        }
        if (savedRole) setRole(savedRole);
      }
      setAuthLoading(false); // Auth check done
    });
    return () => unsubscribe();
  }, []);

  // 2. Listen for Notifications
  useEffect(() => {
    if (!user) return;
    const notifRef = collection(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      "notifications"
    );
    const unsubscribe = onSnapshot(
      notifRef,
      (snapshot) => {
        const msgs = [];
        snapshot.forEach((doc) => msgs.push({ id: doc.id, ...doc.data() }));
        msgs.sort((a, b) => b.timestamp - a.timestamp);

        if (msgs.length > 0) {
          const latest = msgs[0];
          const isRecent = Date.now() - (latest.timestamp || 0) < 10000;
          if (
            latest.id !== latestNotificationIdRef.current &&
            isRecent &&
            latest.senderId !== user.uid
          ) {
            setActiveAlert(latest);
            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          }
          latestNotificationIdRef.current = latest.id;
        }
        setNotifications(msgs);
        setConnectionError(false);
      },
      (error) => {
        if (error.code === "permission-denied") setConnectionError(true);
      }
    );
    return () => unsubscribe();
  }, [user]);

  const handleLogin = (e) => {
    e.preventDefault();

    if (authLoading) {
      alert("系統正在連線中，請稍候...");
      return;
    }

    if (!user) {
      alert("連線失敗，請嘗試重新整理頁面。");
      return;
    }

    if (!userName.trim()) {
      alert("請輸入您的名字！");
      return;
    }

    // Relaxed password check: trimmed and case-insensitive
    if (role === "admin") {
      const normalizedCode = adminCode.trim().toLowerCase();
      if (normalizedCode !== "snorlax") {
        alert("導遊驗證碼錯誤！\n請輸入: snorlax (不分大小寫)");
        return;
      }
    }

    localStorage.setItem(`trip_name_${user.uid}`, userName);
    localStorage.setItem(`trip_role_${user.uid}`, role);
    setHasJoined(true);
  };

  const handleReset = () => {
    if (confirm("確定要重置 App 狀態嗎？這可以解決登入卡住的問題。")) {
      if (user) {
        localStorage.removeItem(`trip_name_${user.uid}`);
        localStorage.removeItem(`trip_role_${user.uid}`);
      }
      setHasJoined(false);
      setUserName("");
      setRole("member");
      setAdminCode("");
      window.location.reload(); // Force refresh to clear any weird memory states
    }
  };

  const sendBroadcast = async () => {
    if (!broadcastText.trim() || !user) return;
    setIsSending(true);
    try {
      const notifRef = collection(
        db,
        "artifacts",
        appId,
        "public",
        "data",
        "notifications"
      );
      await addDoc(notifRef, {
        text: broadcastText,
        senderId: user.uid,
        senderName: userName,
        timestamp: Date.now(),
        type: "alert",
      });
      setBroadcastText("");
    } catch (err) {
      alert("發送失敗，請稍後再試。");
    } finally {
      setIsSending(false);
    }
  };

  const handleAiRewrite = async (style) => {
    if (!broadcastText.trim()) return alert("請先輸入一些文字讓 AI 修改！");
    setIsRewriting(true);
    const systemPrompt = "你是一個負責幫助導遊潤飾廣播內容的 AI 助手。";
    const prompt = `請將這句廣播內容：「${broadcastText}」改寫成「${style}」的語氣。保持簡短有力，適合用手機推播通知。直接給我改寫後的句子即可，不要解釋。`;

    const newText = await callGemini(prompt, systemPrompt);
    setBroadcastText(newText.replace(/^["「]|["」]$/g, ""));
    setIsRewriting(false);
  };

  // Helper to get icon based on type
  const getIcon = (type) => {
    switch (type) {
      case "food":
        return "🍽️";
      case "meeting":
        return "🚩";
      case "hotel":
        return "🏨";
      case "transport":
        return "🚌";
      case "flight":
        return "✈️";
      case "highlight":
        return "✨";
      case "shopping":
        return "🛍️";
      case "rest":
        return "🌙";
      default:
        return "📍";
    }
  };

  // --- Login View ---
  if (!user || !hasJoined) {
    return (
      <div
        className={`min-h-screen ${THEME.background} flex flex-col items-center justify-center p-6 relative`}
      >
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm text-center">
          <div className="bg-teal-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Sun className="w-10 h-10 text-teal-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-slate-800">
            歡迎加入家庭旅遊!
          </h1>
          <p className="text-slate-500 mb-6">請輸入名字以便大家辨識</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="text"
              placeholder="您的名字 (例如: 爸爸, 小明)"
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />

            <div className="flex gap-2 justify-center py-2">
              <button
                type="button"
                onClick={() => {
                  setRole("member");
                  setAdminCode("");
                }}
                className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                  role === "member"
                    ? "bg-teal-50 border-teal-500 text-teal-700 font-bold shadow-sm"
                    : "border-slate-200 text-slate-400 hover:bg-slate-50"
                }`}
              >
                我是團員
              </button>
              <button
                type="button"
                onClick={() => setRole("admin")}
                className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                  role === "admin"
                    ? "bg-orange-50 border-orange-500 text-orange-700 font-bold shadow-sm"
                    : "border-slate-200 text-slate-400 hover:bg-slate-50"
                }`}
              >
                我是導遊
              </button>
            </div>

            {role === "admin" && (
              <div className="relative animate-fade-in-up">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-orange-400" />
                <input
                  type="text"
                  placeholder="輸入驗證碼: snorlax"
                  className="w-full pl-10 p-3 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-orange-50 text-slate-700"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className={`w-full ${THEME.primary} text-white font-bold py-3 rounded-lg hover:bg-teal-700 transition shadow-lg shadow-teal-200 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {authLoading ? "系統連線中..." : "加入旅程"}
            </button>
          </form>
        </div>

        {/* Emergency Reset Button */}
        <button
          onClick={handleReset}
          className="absolute bottom-6 text-slate-400 text-xs flex items-center gap-1 hover:text-slate-600"
        >
          <RefreshCw className="w-3 h-3" /> 重置系統狀態
        </button>
      </div>
    );
  }

  // --- Main View ---
  return (
    <div className={`min-h-screen ${THEME.background} pb-24`}>
      {activeAlert && (
        <NotificationToast
          message={activeAlert}
          onClose={() => setActiveAlert(null)}
        />
      )}
      {connectionError && (
        <div className="bg-red-500 text-white px-4 py-2 text-center text-sm">
          ⚠️ 連線權限異常，請嘗試重新整理頁面。
        </div>
      )}

      <header
        className={`${THEME.primary} text-white p-4 sticky top-0 z-30 shadow-md`}
      >
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5" />
            <h1 className="font-bold text-lg">家庭旅遊 Hub</h1>
          </div>
          <div className="text-xs bg-white/20 px-2 py-1 rounded-full flex items-center gap-1">
            <User className="w-3 h-3" />
            {userName} ({role === "admin" ? "導遊" : "團員"})
          </div>
        </div>
      </header>

      <main className="p-4 max-w-lg mx-auto">
        {view === "itinerary" && (
          <div className="space-y-4">
            {/* Itinerary Mode Toggle */}
            <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-200 flex mb-4">
              <button
                onClick={() => setItineraryViewMode("daily")}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                  itineraryViewMode === "daily"
                    ? "bg-teal-500 text-white shadow-md"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                當日行程
              </button>
              <button
                onClick={() => setItineraryViewMode("full")}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                  itineraryViewMode === "full"
                    ? "bg-teal-500 text-white shadow-md"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                總行程表
              </button>
            </div>

            {/* DAILY VIEW */}
            {itineraryViewMode === "daily" && (
              <div className="animate-fade-in">
                {/* Day Selector */}
                <div className="flex gap-2 overflow-x-auto pb-2 mb-2 scrollbar-hide">
                  {FULL_ITINERARY.map((day) => (
                    <button
                      key={day.day}
                      onClick={() => setSelectedDay(day.day)}
                      className={`flex-shrink-0 px-4 py-2 rounded-full text-sm whitespace-nowrap border transition-all ${
                        selectedDay === day.day
                          ? "bg-orange-500 text-white border-orange-500 shadow-md transform scale-105"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      Day {day.day} ({day.date.split(" ")[0]})
                    </button>
                  ))}
                </div>

                {/* Day Header */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-orange-500 text-xs font-bold uppercase tracking-wider mb-1">
                        Day {selectedDay} •{" "}
                        {FULL_ITINERARY[selectedDay - 1].date}
                      </h2>
                      <h3 className="text-xl font-bold text-slate-800">
                        {FULL_ITINERARY[selectedDay - 1].title}
                      </h3>
                    </div>
                    <span className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-lg font-mono">
                      {FULL_ITINERARY[selectedDay - 1].location}
                    </span>
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-4 pl-2">
                  {FULL_ITINERARY[selectedDay - 1].events.map((item, idx) => (
                    <div key={idx} className="flex gap-4 relative group">
                      {/* Connecting Line */}
                      {idx !==
                        FULL_ITINERARY[selectedDay - 1].events.length - 1 && (
                        <div className="absolute left-[19px] top-10 bottom-[-16px] w-0.5 bg-slate-200"></div>
                      )}

                      {/* Icon */}
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 bg-white border-2 
                        ${
                          item.type === "highlight"
                            ? "border-orange-400 text-xl shadow-orange-100 shadow-lg"
                            : "border-slate-100 shadow-sm text-lg"
                        }`}
                      >
                        {getIcon(item.type)}
                      </div>

                      {/* Content Card */}
                      <div
                        className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex-1 transition-transform active:scale-[0.99] 
                        ${
                          item.type === "highlight"
                            ? "ring-2 ring-orange-100 bg-orange-50/30"
                            : ""
                        }`}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="font-bold text-slate-800">
                            {item.time}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-700 text-lg mb-2">
                          {item.title}
                        </h4>
                        <div className="text-slate-600 text-sm leading-relaxed bg-slate-50 p-3 rounded-lg">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FULL ITINERARY VIEW (Accordion List) */}
            {itineraryViewMode === "full" && (
              <div className="space-y-3 animate-fade-in">
                {FULL_ITINERARY.map((day) => (
                  <div
                    key={day.day}
                    className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
                  >
                    <button
                      onClick={() =>
                        setExpandedDay(expandedDay === day.day ? null : day.day)
                      }
                      className="w-full p-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="bg-teal-500 text-white w-10 h-10 rounded-lg flex flex-col items-center justify-center text-xs font-bold leading-none shadow-sm">
                          <span>Day</span>
                          <span className="text-base">{day.day}</span>
                        </div>
                        <div className="text-left">
                          <p className="text-xs text-slate-500 font-bold">
                            {day.date}
                          </p>
                          <p className="font-bold text-slate-800">
                            {day.title}
                          </p>
                        </div>
                      </div>
                      {expandedDay === day.day ? (
                        <ChevronDown className="text-slate-400 w-5 h-5" />
                      ) : (
                        <ChevronRight className="text-slate-400 w-5 h-5" />
                      )}
                    </button>

                    {/* Expanded Content */}
                    {expandedDay === day.day && (
                      <div className="p-4 border-t border-slate-100 bg-white">
                        <div className="space-y-4">
                          {day.events.map((event, eIdx) => (
                            <div key={eIdx} className="flex gap-3 text-sm">
                              <div className="w-12 font-mono text-slate-400 shrink-0 text-right">
                                {event.time}
                              </div>
                              <div>
                                <p className="font-bold text-slate-700">
                                  {event.title}
                                </p>
                                <p className="text-slate-500 text-xs mt-0.5 line-clamp-2">
                                  {event.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                          <button
                            onClick={() => {
                              setSelectedDay(day.day);
                              setItineraryViewMode("daily");
                            }}
                            className="w-full mt-2 py-2 text-center text-teal-600 text-xs font-bold bg-teal-50 rounded-lg hover:bg-teal-100"
                          >
                            查看當日詳情 &rarr;
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "broadcast" && (
          <div className="space-y-6">
            {role === "admin" ? (
              <div className="bg-white p-5 rounded-2xl shadow-lg border-2 border-orange-100">
                <div className="flex items-center gap-2 mb-4 text-orange-600">
                  <Megaphone className="w-5 h-5" />
                  <h3 className="font-bold">發送廣播</h3>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4">
                  {["大家集合！", "吃飯囉！", "要拍照了！", "上車出發！"].map(
                    (t) => (
                      <button
                        key={t}
                        onClick={() => setBroadcastText(t)}
                        className="bg-orange-50 text-orange-700 text-sm py-2 px-3 rounded-lg hover:bg-orange-100"
                      >
                        {t}
                      </button>
                    )
                  )}
                </div>

                <div className="mb-4">
                  <div className="flex gap-2 items-center mb-2">
                    <textarea
                      value={broadcastText}
                      onChange={(e) => setBroadcastText(e.target.value)}
                      placeholder="輸入訊息，或點擊下方 ✨ 讓 AI 幫您寫..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:border-orange-500 h-24 text-sm"
                    />
                  </div>
                  {/* Gemini AI Writer Features */}
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    <div className="flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap mr-1">
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                      AI 潤飾:
                    </div>
                    <button
                      onClick={() => handleAiRewrite("幽默風趣")}
                      disabled={isRewriting}
                      className="bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full hover:bg-indigo-100 whitespace-nowrap flex items-center gap-1 border border-indigo-200"
                    >
                      {isRewriting ? (
                        <Sparkles className="w-3 h-3 animate-spin" />
                      ) : (
                        "🤣 幽默"
                      )}
                    </button>
                    <button
                      onClick={() => handleAiRewrite("緊急嚴肅")}
                      disabled={isRewriting}
                      className="bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full hover:bg-indigo-100 whitespace-nowrap flex items-center gap-1 border border-indigo-200"
                    >
                      {isRewriting ? (
                        <Sparkles className="w-3 h-3 animate-spin" />
                      ) : (
                        "🚨 緊急"
                      )}
                    </button>
                    <button
                      onClick={() => handleAiRewrite("溫暖詩意")}
                      disabled={isRewriting}
                      className="bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full hover:bg-indigo-100 whitespace-nowrap flex items-center gap-1 border border-indigo-200"
                    >
                      {isRewriting ? (
                        <Sparkles className="w-3 h-3 animate-spin" />
                      ) : (
                        "🌸 詩意"
                      )}
                    </button>
                  </div>
                </div>

                <button
                  onClick={sendBroadcast}
                  disabled={isSending}
                  className="w-full bg-orange-500 text-white px-4 py-3 rounded-xl font-bold hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSending ? (
                    "發送中..."
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> 發送全體通知
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="bg-teal-50 p-4 rounded-xl border border-teal-100 text-center">
                <p className="text-teal-800 text-sm">
                  您是團員，請留意下方的通知列表。
                </p>
              </div>
            )}

            <div>
              <h3 className="font-bold text-lg mb-4 text-slate-700">
                通知歷史紀錄
              </h3>
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-center text-slate-400 py-8">
                    目前還沒有廣播消息
                  </p>
                ) : (
                  notifications.map((note) => (
                    <div
                      key={note.id}
                      className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-l-orange-500 flex justify-between items-start"
                    >
                      <div>
                        <p className="font-bold text-slate-800 text-lg">
                          {note.text}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          由 {note.senderName} 發送 •{" "}
                          {new Date(note.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-around items-center z-40 max-w-lg mx-auto">
        <button
          onClick={() => setView("itinerary")}
          className={`flex flex-col items-center gap-1 ${
            view === "itinerary" ? "text-teal-600" : "text-slate-400"
          }`}
        >
          <Map className="w-6 h-6" />
          <span className="text-xs font-medium">行程</span>
        </button>

        <button
          onClick={() => setView("broadcast")}
          className={`flex flex-col items-center gap-1 relative ${
            view === "broadcast" ? "text-orange-500" : "text-slate-400"
          }`}
        >
          {notifications.length > 0 && (
            <span className="absolute -top-1 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
          )}
          <Megaphone className="w-6 h-6" />
          <span className="text-xs font-medium">廣播</span>
        </button>
      </nav>
    </div>
  );
}

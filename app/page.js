"use client";

import { useEffect, useState } from "react";

const NEUTRAL_COLORS = [
  "black",
  "white",
  "cream",
  "beige",
  "tan",
  "camel",
  "khaki",
  "grey",
  "gray",
  "charcoal",
  "navy",
  "brown",
  "denim",
];

const STARTER_FEED = [
  {
    id: "starter-1",
    author: "Nadia · Cairo",
    outfitName: "Evening Linen & Loafers",
    caption: "Effortless smart-casual balance for coffee after work.",
    tags: ["Clean", "Neutral"],
    likes: 12,
    liked: false,
    photos: [],
  },
  {
    id: "starter-2",
    author: "Salma · Maadi",
    outfitName: "Monochrome Weekend Edit",
    caption: "Simple layered top with clean basics—easy to rewear all week.",
    tags: ["Minimal", "Weekend"],
    likes: 8,
    liked: false,
    photos: [],
  },
];

function isNeutral(color) {
  if (!color) return false;
  const lower = color.toLowerCase();
  return NEUTRAL_COLORS.some((n) => lower.includes(n));
}

function colorsMatch(c1, c2) {
  if (!c1 || !c2) return true;
  const a = c1.toLowerCase().trim();
  const b = c2.toLowerCase().trim();
  if (a === b) return true;
  if (isNeutral(a) || isNeutral(b)) return true;
  return false;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function compressImage(file, maxWidth = 600, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getTodayISO() {
  return new Date().toISOString().split("T")[0];
}

function formatDateLabel(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

const THEME = {
  bg: "#fbf8f4",
  surface: "#ffffff",
  surfaceSoft: "#f6f1ea",
  border: "#e8dfd3",
  ink: "#261f1b",
  muted: "#74685f",
  accent: "#9f4a38",
  accentSoft: "#f9ece8",
  accentBorder: "#e7b9ae",
  cleanBg: "#edf7f1",
  cleanInk: "#1f6843",
  laundryBg: "#fef5e4",
  laundryInk: "#995c12",
};

const inputStyle = {
  padding: "9px 12px",
  borderRadius: 10,
  border: `1px solid ${THEME.border}`,
  background: THEME.surface,
  color: THEME.ink,
  fontSize: 14,
  outline: "none",
};

const primaryBtnStyle = {
  padding: "9px 16px",
  borderRadius: 10,
  border: "none",
  background: THEME.accent,
  color: "#fff",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

export default function HomePage() {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authed, setAuthed] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [activeTab, setActiveTab] = useState("wardrobe");
  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [message, setMessage] = useState("Checking session...");

  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Tops");
  const [itemColor, setItemColor] = useState("");
  const [itemBrand, setItemBrand] = useState("");
  const [itemImage, setItemImage] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [outfitName, setOutfitName] = useState("");

  const [calendarPlan, setCalendarPlan] = useState({});
  const [planDate, setPlanDate] = useState(getTodayISO());
  const [planOutfitId, setPlanOutfitId] = useState("");

  const [feedPosts, setFeedPosts] = useState(STARTER_FEED);
  const [shareOutfitId, setShareOutfitId] = useState("");
  const [shareCaption, setShareCaption] = useState("");

  const calendarStorageKey = `freya_calendar_${userEmail || "guest"}`;
  const feedStorageKey = "freya_lookbook_feed_v1";

  useEffect(() => {
    try {
      const savedFeed = localStorage.getItem(feedStorageKey);
      if (savedFeed) {
        const parsed = JSON.parse(savedFeed);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFeedPosts(parsed);
        }
      }
    } catch {
      // keep starter feed
    }
  }, []);

  useEffect(() => {
    if (!authed) return;
    try {
      const saved = localStorage.getItem(calendarStorageKey);
      if (saved) {
        setCalendarPlan(JSON.parse(saved));
      } else {
        setCalendarPlan({});
      }
    } catch {
      setCalendarPlan({});
    }
  }, [authed, calendarStorageKey]);

  function saveCalendarPlan(nextPlan) {
    setCalendarPlan(nextPlan);
    try {
      localStorage.setItem(calendarStorageKey, JSON.stringify(nextPlan));
    } catch {
      // ignore storage quota errors
    }
  }

  function saveFeedPosts(nextPosts) {
    setFeedPosts(nextPosts);
    try {
      localStorage.setItem(feedStorageKey, JSON.stringify(nextPosts));
    } catch {
      // ignore storage quota errors
    }
  }

  async function loadWorkspace() {
    try {
      const [wardrobeRes, outfitsRes] = await Promise.all([
        fetch("/api/wardrobe"),
        fetch("/api/outfits"),
      ]);

      if (wardrobeRes.status === 401 || outfitsRes.status === 401) {
        setAuthed(false);
        setMessage("Sign in or create an account to open your wardrobe.");
        return;
      }

      const wardrobeData = await wardrobeRes.json();
      const outfitsData = await outfitsRes.json();
      const loadedOutfits = outfitsData.outfits || [];

      setAuthed(true);
      setItems(wardrobeData.items || []);
      setOutfits(loadedOutfits);
      if (loadedOutfits.length > 0) {
        const firstId = String(loadedOutfits[0].id);
        setPlanOutfitId((prev) =>
          loadedOutfits.some((o) => String(o.id) === String(prev)) ? prev : firstId
        );
        setShareOutfitId((prev) =>
          loadedOutfits.some((o) => String(o.id) === String(prev)) ? prev : firstId
        );
      }
      setMessage("Your personal digital wardrobe & stylist.");
    } catch {
      setAuthed(false);
      setMessage("Could not reach API routes.");
    }
  }

  useEffect(() => {
    loadWorkspace();
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setMessage("Working...");

    const endpoint =
      mode === "register" ? "/api/auth/register" : "/api/auth/login";
    const payload =
      mode === "register"
        ? { username, email, password }
        : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage(data.error || "Authentication failed.");
        return;
      }

      setUserEmail(email.trim().toLowerCase());
      setPassword("");
      await loadWorkspace();
    } catch {
      setMessage("Network error while signing in.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthed(false);
    setUserEmail("");
    setItems([]);
    setOutfits([]);
    setSelectedItemIds([]);
    setActiveTab("wardrobe");
    setMessage("Signed out.");
  }

  async function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setItemImage(compressed);
      setMessage("Photo ready to upload.");
    } catch {
      setMessage("Could not process image.");
    }
  }

  async function handleAddItem(e) {
    e.preventDefault();
    if (!itemName.trim()) {
      setMessage("Please enter an item name.");
      return;
    }

    const res = await fetch("/api/wardrobe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: itemName.trim(),
        category: itemCategory,
        color: itemColor.trim() || null,
        brand: itemBrand.trim() || null,
        image_url: itemImage || null,
      }),
    });

    if (res.ok) {
      setItemName("");
      setItemColor("");
      setItemBrand("");
      setItemImage("");
      setMessage("Added item to wardrobe.");
      await loadWorkspace();
    } else {
      const data = await res.json();
      setMessage(data.error || "Could not add wardrobe item.");
    }
  }

  async function handleToggleLaundry(item) {
    const nextStatus = item.laundry_status === "laundry" ? "clean" : "laundry";
    const res = await fetch("/api/wardrobe", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, laundry_status: nextStatus }),
    });

    if (res.ok) {
      if (nextStatus === "laundry") {
        setSelectedItemIds((prev) => prev.filter((id) => id !== item.id));
      }
      setMessage(
        nextStatus === "laundry"
          ? `Sent "${item.name}" to laundry.`
          : `Marked "${item.name}" as clean.`
      );
      await loadWorkspace();
    }
  }

  async function handleDeleteItem(id) {
    const res = await fetch(`/api/wardrobe?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setSelectedItemIds((prev) => prev.filter((itemId) => itemId !== id));
      setMessage("Item removed.");
      await loadWorkspace();
    }
  }

  function toggleSelectItem(item) {
    if (item.laundry_status === "laundry") {
      setMessage(`"${item.name}" is in laundry — mark it clean first to style it.`);
      return;
    }
    setSelectedItemIds((prev) =>
      prev.includes(item.id)
        ? prev.filter((itemId) => itemId !== item.id)
        : [...prev, item.id]
    );
  }

  function handleStyleMe() {
    const cleanItems = items.filter((i) => (i.laundry_status || "clean") === "clean");
    if (cleanItems.length < 2) {
      setMessage("Add at least 2 clean items to generate an outfit.");
      return;
    }

    const byCategory = (cat) =>
      cleanItems.filter((i) => (i.category || "").toLowerCase() === cat.toLowerCase());

    const tops = byCategory("Tops");
    const bottoms = byCategory("Bottoms");
    const outerwear = byCategory("Outerwear");
    const shoes = byCategory("Shoes");
    const accessories = byCategory("Accessories");

    const picked = [];
    const anchor =
      tops.length > 0
        ? pickRandom(tops)
        : bottoms.length > 0
        ? pickRandom(bottoms)
        : pickRandom(cleanItems);
    picked.push(anchor);

    const candidatePools = [
      ...(tops.length > 0 && anchor.category !== "Tops" ? [tops] : []),
      ...(bottoms.length > 0 && anchor.category !== "Bottoms" ? [bottoms] : []),
      ...(shoes.length > 0 ? [shoes] : []),
      ...(outerwear.length > 0 && Math.random() > 0.35 ? [outerwear] : []),
      ...(accessories.length > 0 && Math.random() > 0.45 ? [accessories] : []),
    ];

    for (const pool of candidatePools) {
      const harmonious = pool.filter((candidate) =>
        picked.every((existing) => colorsMatch(existing.color, candidate.color))
      );
      const chosen = pickRandom(harmonious.length > 0 ? harmonious : pool);
      if (!picked.some((p) => p.id === chosen.id)) {
        picked.push(chosen);
      }
    }

    if (picked.length < 2) {
      const remaining = cleanItems.filter((c) => !picked.some((p) => p.id === c.id));
      while (picked.length < Math.min(3, cleanItems.length) && remaining.length > 0) {
        const next = pickRandom(remaining);
        picked.push(next);
        remaining.splice(remaining.indexOf(next), 1);
      }
    }

    setSelectedItemIds(picked.map((p) => p.id));
    if (!outfitName.trim()) {
      const leadColor = anchor.color ? `${anchor.color} ` : "";
      setOutfitName(`${leadColor}${anchor.name} Look`.trim());
    }
    setMessage(`Styled a ${picked.length}-piece look from your clean wardrobe!`);
  }

  async function handleAddOutfit(e) {
    e.preventDefault();
    if (!outfitName.trim()) {
      setMessage("Please enter an outfit name.");
      return;
    }

    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: outfitName.trim(),
        item_ids: selectedItemIds,
      }),
    });

    if (res.ok) {
      const created = await res.json();
      setOutfitName("");
      setSelectedItemIds([]);
      if (created.outfit?.id) {
        const idStr = String(created.outfit.id);
        setPlanOutfitId(idStr);
        setShareOutfitId(idStr);
      }
      setMessage("Outfit saved!");
      await loadWorkspace();
    } else {
      const data = await res.json();
      setMessage(data.error || "Could not create outfit.");
    }
  }

  async function handleDeleteOutfit(id) {
    const res = await fetch(`/api/outfits?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      const nextPlan = Object.fromEntries(
        Object.entries(calendarPlan).filter(([, assignedId]) => String(assignedId) !== String(id))
      );
      saveCalendarPlan(nextPlan);
      setMessage("Outfit deleted.");
      await loadWorkspace();
    }
  }

  function handleScheduleOutfit(e) {
    e.preventDefault();
    if (!planDate || !planOutfitId) {
      setMessage("Pick a date and a saved outfit to schedule.");
      return;
    }
    const nextPlan = { ...calendarPlan, [planDate]: planOutfitId };
    saveCalendarPlan(nextPlan);
    setMessage(`Scheduled outfit for ${formatDateLabel(planDate)}.`);
  }

  function handleUnscheduleDate(dateKey) {
    const nextPlan = { ...calendarPlan };
    delete nextPlan[dateKey];
    saveCalendarPlan(nextPlan);
    setMessage(`Cleared plan for ${formatDateLabel(dateKey)}.`);
  }

  function handleShareToFeed(e) {
    e.preventDefault();
    const chosenOutfit = outfits.find((o) => String(o.id) === String(shareOutfitId));
    if (!chosenOutfit) {
      setMessage("Save an outfit first before posting to the lookbook.");
      return;
    }

    const outfitPhotos = items
      .filter((item) => (chosenOutfit.item_ids || []).includes(item.id) && item.image_url)
      .map((item) => item.image_url);

    const handleName = userEmail ? userEmail.split("@")[0] : "You";
    const newPost = {
      id: `post-${Date.now()}`,
      author: handleName,
      outfitName: chosenOutfit.name,
      caption: shareCaption.trim() || "Sharing my latest look from Freya.",
      tags: ["Freya Lookbook"],
      likes: 1,
      liked: true,
      photos: outfitPhotos,
    };

    saveFeedPosts([newPost, ...feedPosts]);
    setShareCaption("");
    setMessage(`Posted "${chosenOutfit.name}" to the lookbook feed!`);
  }

  function handleToggleLike(postId) {
    const nextPosts = feedPosts.map((post) => {
      if (post.id !== postId) return post;
      const nextLiked = !post.liked;
      return {
        ...post,
        liked: nextLiked,
        likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
      };
    });
    saveFeedPosts(nextPosts);
  }

  const filteredItems = items.filter((item) => {
    const status = item.laundry_status || "clean";
    if (statusFilter !== "all" && status !== statusFilter) return false;
    if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
    return true;
  });

  const selectedItems = items.filter((item) => selectedItemIds.includes(item.id));
  const laundryCount = items.filter((i) => i.laundry_status === "laundry").length;
  const scheduledDates = Object.keys(calendarPlan).sort();

  const TABS = [
    { id: "wardrobe", label: `Wardrobe & Stylist (${items.length})` },
    { id: "calendar", label: `Calendar (${scheduledDates.length})` },
    { id: "lookbook", label: `Lookbook (${feedPosts.length})` },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `linear-gradient(180deg, ${THEME.surfaceSoft} 0%, ${THEME.bg} 280px)`,
        color: THEME.ink,
        padding: "32px 20px 64px",
      }}
    >
      <main style={{ maxWidth: 1140, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
            padding: "18px 22px",
            borderRadius: 16,
            background: THEME.surface,
            border: `1px solid ${THEME.border}`,
            marginBottom: 22,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em", margin: 0 }}>
                Freya
              </h1>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "3px 9px",
                  borderRadius: 999,
                  background: THEME.accentSoft,
                  color: THEME.accent,
                  border: `1px solid ${THEME.accentBorder}`,
                }}
              >
                ATELIER
              </span>
            </div>
            <p style={{ marginTop: 4, color: THEME.muted, fontSize: 14 }}>{message}</p>
          </div>

          {authed && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <nav
                style={{
                  display: "flex",
                  gap: 4,
                  padding: 4,
                  borderRadius: 12,
                  background: THEME.surfaceSoft,
                  border: `1px solid ${THEME.border}`,
                }}
              >
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      style={{
                        padding: "7px 14px",
                        borderRadius: 9,
                        border: "none",
                        background: active ? THEME.accent : "transparent",
                        color: active ? "#fff" : THEME.ink,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>

              <button
                onClick={handleLogout}
                style={{
                  padding: "8px 14px",
                  borderRadius: 10,
                  border: `1px solid ${THEME.border}`,
                  background: THEME.surface,
                  color: THEME.muted,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Log out
              </button>
            </div>
          )}
        </header>

        {!authed ? (
          <section
            style={{
              maxWidth: 420,
              margin: "32px auto",
              background: THEME.surface,
              padding: 26,
              borderRadius: 16,
              border: `1px solid ${THEME.border}`,
            }}
          >
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              <button
                type="button"
                onClick={() => setMode("login")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: `1px solid ${THEME.accent}`,
                  background: mode === "login" ? THEME.accent : THEME.surface,
                  color: mode === "login" ? "#fff" : THEME.accent,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: `1px solid ${THEME.accent}`,
                  background: mode === "register" ? THEME.accent : THEME.surface,
                  color: mode === "register" ? "#fff" : THEME.accent,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: 12 }}>
              {mode === "register" && (
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  style={inputStyle}
                />
              )}
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={inputStyle}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={inputStyle}
              />
              <button type="submit" style={{ ...primaryBtnStyle, padding: 11 }}>
                {mode === "register" ? "Create Account" : "Sign In"}
              </button>
            </form>
          </section>
        ) : activeTab === "wardrobe" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 22 }}>
            <section
              style={{
                background: THEME.surface,
                padding: 22,
                borderRadius: 16,
                border: `1px solid ${THEME.border}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                }}
              >
                <h2 style={{ fontSize: 18, margin: 0 }}>
                  Wardrobe ({items.length}) ·{" "}
                  <span style={{ color: THEME.laundryInk, fontSize: 14 }}>
                    {laundryCount} in laundry
                  </span>
                </h2>
                <span style={{ fontSize: 12, color: THEME.muted }}>
                  Click clean items to style
                </span>
              </div>

              <form
                onSubmit={handleAddItem}
                style={{
                  display: "grid",
                  gap: 10,
                  marginBottom: 16,
                  padding: 14,
                  borderRadius: 12,
                  background: THEME.surfaceSoft,
                  border: `1px solid ${THEME.border}`,
                }}
              >
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Item name (e.g. Linen blazer)"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="Tops">Tops</option>
                    <option value="Bottoms">Bottoms</option>
                    <option value="Outerwear">Outerwear</option>
                    <option value="Shoes">Shoes</option>
                    <option value="Accessories">Accessories</option>
                  </select>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Color (e.g. Terracotta)"
                    value={itemColor}
                    onChange={(e) => setItemColor(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <input
                    type="text"
                    placeholder="Brand (e.g. Zara)"
                    value={itemBrand}
                    onChange={(e) => setItemBrand(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                  />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <label
                    style={{
                      padding: "8px 12px",
                      borderRadius: 10,
                      border: `1px dashed ${THEME.accentBorder}`,
                      background: THEME.surface,
                      cursor: "pointer",
                      fontSize: 13,
                      color: THEME.accent,
                      fontWeight: 500,
                    }}
                  >
                    {itemImage ? "Change Photo" : "+ Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      style={{ display: "none" }}
                    />
                  </label>

                  {itemImage && (
                    <img
                      src={itemImage}
                      alt="Preview"
                      style={{
                        width: 44,
                        height: 44,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: `1px solid ${THEME.border}`,
                      }}
                    />
                  )}

                  <button type="submit" style={{ ...primaryBtnStyle, marginLeft: "auto" }}>
                    Add Item
                  </button>
                </div>
              </form>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 6,
                  marginBottom: 14,
                  paddingBottom: 12,
                  borderBottom: `1px solid ${THEME.border}`,
                }}
              >
                {[
                  { key: "all", label: "All" },
                  { key: "clean", label: "Clean" },
                  { key: "laundry", label: "In Laundry" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    style={{
                      padding: "5px 12px",
                      borderRadius: 999,
                      border: `1px solid ${
                        statusFilter === tab.key ? THEME.accent : THEME.border
                      }`,
                      background: statusFilter === tab.key ? THEME.accent : THEME.surface,
                      color: statusFilter === tab.key ? "#fff" : THEME.muted,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{ ...inputStyle, marginLeft: "auto", padding: "5px 10px", fontSize: 12 }}
                >
                  <option value="All">All Categories</option>
                  <option value="Tops">Tops</option>
                  <option value="Bottoms">Bottoms</option>
                  <option value="Outerwear">Outerwear</option>
                  <option value="Shoes">Shoes</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))",
                  gap: 12,
                }}
              >
                {filteredItems.map((item) => {
                  const isSelected = selectedItemIds.includes(item.id);
                  const inLaundry = item.laundry_status === "laundry";

                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleSelectItem(item)}
                      style={{
                        position: "relative",
                        border: isSelected
                          ? `2px solid ${THEME.accent}`
                          : `1px solid ${THEME.border}`,
                        borderRadius: 12,
                        overflow: "hidden",
                        background: isSelected ? THEME.accentSoft : THEME.surfaceSoft,
                        opacity: inLaundry ? 0.72 : 1,
                        cursor: "pointer",
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item.id);
                        }}
                        title="Delete item"
                        style={{
                          position: "absolute",
                          top: 6,
                          right: 6,
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          border: "none",
                          background: "rgba(38, 31, 27, 0.72)",
                          color: "#fff",
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        ×
                      </button>

                      {isSelected && (
                        <span
                          style={{
                            position: "absolute",
                            top: 6,
                            left: 6,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: THEME.accent,
                            color: "#fff",
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          Selected
                        </span>
                      )}

                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          style={{
                            width: "100%",
                            height: 150,
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: 150,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: THEME.muted,
                            fontSize: 12,
                            background: THEME.surface,
                          }}
                        >
                          No photo
                        </div>
                      )}

                      <div style={{ padding: 10, background: THEME.surface }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2 }}>
                          {[item.category, item.color].filter(Boolean).join(" · ")}
                        </div>
                        {item.brand && (
                          <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2 }}>
                            {item.brand}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleLaundry(item);
                          }}
                          style={{
                            marginTop: 8,
                            width: "100%",
                            padding: "5px 8px",
                            borderRadius: 8,
                            border: "none",
                            background: inLaundry ? THEME.laundryBg : THEME.cleanBg,
                            color: inLaundry ? THEME.laundryInk : THEME.cleanInk,
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {inLaundry ? "In Laundry · Mark Clean" : "Clean · Send to Laundry"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section
              style={{
                background: THEME.surface,
                padding: 22,
                borderRadius: 16,
                border: `1px solid ${THEME.border}`,
                alignSelf: "start",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <h2 style={{ fontSize: 18, margin: 0 }}>
                  Outfit Builder ({outfits.length})
                </h2>
                <button
                  type="button"
                  onClick={handleStyleMe}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 10,
                    border: `1px solid ${THEME.accentBorder}`,
                    background: THEME.accentSoft,
                    color: THEME.accent,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ✦ Style Me
                </button>
              </div>

              <form
                onSubmit={handleAddOutfit}
                style={{ display: "grid", gap: 10, marginBottom: 18 }}
              >
                <div
                  style={{
                    minHeight: 68,
                    padding: 10,
                    borderRadius: 12,
                    border: `1px dashed ${THEME.border}`,
                    background: THEME.surfaceSoft,
                  }}
                >
                  {selectedItems.length === 0 ? (
                    <p style={{ fontSize: 13, color: THEME.muted, margin: 0 }}>
                      Click <strong>Style Me</strong> or select clean clothing cards on the left.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {selectedItems.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "4px 8px",
                            borderRadius: 8,
                            background: THEME.surface,
                            border: `1px solid ${THEME.border}`,
                            fontSize: 12,
                          }}
                        >
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              style={{
                                width: 24,
                                height: 24,
                                objectFit: "cover",
                                borderRadius: 4,
                              }}
                            />
                          )}
                          <span>{item.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Outfit name (e.g. Friday dinner)"
                    value={outfitName}
                    onChange={(e) => setOutfitName(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <button type="submit" style={primaryBtnStyle}>
                    Save Outfit
                  </button>
                </div>
              </form>

              <div style={{ display: "grid", gap: 12 }}>
                {outfits.map((outfit) => {
                  const outfitItems = items.filter((item) =>
                    (outfit.item_ids || []).includes(item.id)
                  );
                  const hasLaundryItem = outfitItems.some(
                    (item) => item.laundry_status === "laundry"
                  );

                  return (
                    <div
                      key={outfit.id}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        border: `1px solid ${THEME.border}`,
                        background: THEME.surfaceSoft,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: outfitItems.length ? 8 : 0,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: 15 }}>{outfit.name}</strong>
                          {hasLaundryItem && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: "2px 7px",
                                borderRadius: 999,
                                background: THEME.laundryBg,
                                color: THEME.laundryInk,
                              }}
                            >
                              Needs laundry
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteOutfit(outfit.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: THEME.muted,
                            cursor: "pointer",
                            fontSize: 12,
                          }}
                        >
                          Delete
                        </button>
                      </div>

                      {outfitItems.length > 0 && (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {outfitItems.map((item) => (
                            <div key={item.id} style={{ width: 56, textAlign: "center" }}>
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  style={{
                                    width: 56,
                                    height: 56,
                                    objectFit: "cover",
                                    borderRadius: 8,
                                    border: `1px solid ${THEME.border}`,
                                    opacity: item.laundry_status === "laundry" ? 0.5 : 1,
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: 8,
                                    background: THEME.surface,
                                    border: `1px solid ${THEME.border}`,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 10,
                                    color: THEME.muted,
                                    padding: 4,
                                  }}
                                >
                                  {item.name}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : activeTab === "calendar" ? (
          <section
            style={{
              maxWidth: 720,
              background: THEME.surface,
              padding: 24,
              borderRadius: 16,
              border: `1px solid ${THEME.border}`,
            }}
          >
            <h2 style={{ fontSize: 18, marginTop: 0, marginBottom: 14 }}>
              Outfit Calendar ({scheduledDates.length})
            </h2>

            <form
              onSubmit={handleScheduleOutfit}
              style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}
            >
              <input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                style={inputStyle}
              />
              <select
                value={planOutfitId}
                onChange={(e) => setPlanOutfitId(e.target.value)}
                style={{ ...inputStyle, flex: 1, minWidth: 160 }}
              >
                {outfits.length === 0 ? (
                  <option value="">Save an outfit first</option>
                ) : (
                  outfits.map((outfit) => (
                    <option key={outfit.id} value={outfit.id}>
                      {outfit.name}
                    </option>
                  ))
                )}
              </select>
              <button type="submit" style={primaryBtnStyle}>
                Plan Date
              </button>
            </form>

            {scheduledDates.length === 0 ? (
              <p style={{ fontSize: 13, color: THEME.muted }}>
                No upcoming outfits scheduled yet. Pick a date and outfit above.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {scheduledDates.map((dateKey) => {
                  const assignedOutfit = outfits.find(
                    (o) => String(o.id) === String(calendarPlan[dateKey])
                  );
                  return (
                    <div
                      key={dateKey}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        borderRadius: 12,
                        border: `1px solid ${THEME.border}`,
                        background: THEME.surfaceSoft,
                        fontSize: 14,
                      }}
                    >
                      <div>
                        <strong>{formatDateLabel(dateKey)}</strong>
                        <span style={{ color: THEME.accent, fontWeight: 600, marginLeft: 10 }}>
                          {assignedOutfit ? assignedOutfit.name : "Saved outfit"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnscheduleDate(dateKey)}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: THEME.muted,
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <section
            style={{
              background: THEME.surface,
              padding: 24,
              borderRadius: 16,
              border: `1px solid ${THEME.border}`,
            }}
          >
            <h2 style={{ fontSize: 18, marginTop: 0, marginBottom: 14 }}>
              Lookbook Feed ({feedPosts.length})
            </h2>

            <form
              onSubmit={handleShareToFeed}
              style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}
            >
              <select
                value={shareOutfitId}
                onChange={(e) => setShareOutfitId(e.target.value)}
                style={{ ...inputStyle, minWidth: 180 }}
              >
                {outfits.length === 0 ? (
                  <option value="">Save an outfit to share</option>
                ) : (
                  outfits.map((outfit) => (
                    <option key={outfit.id} value={outfit.id}>
                      {outfit.name}
                    </option>
                  ))
                )}
              </select>

              <input
                type="text"
                placeholder="Add a styling note or occasion..."
                value={shareCaption}
                onChange={(e) => setShareCaption(e.target.value)}
                style={{ ...inputStyle, flex: 1, minWidth: 220 }}
              />

              <button type="submit" style={primaryBtnStyle}>
                Share Look
              </button>
            </form>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: 14,
              }}
            >
              {feedPosts.map((post) => (
                <article
                  key={post.id}
                  style={{
                    border: `1px solid ${THEME.border}`,
                    borderRadius: 12,
                    padding: 14,
                    background: THEME.surfaceSoft,
                    display: "grid",
                    gap: 10,
                    alignContent: "space-between",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 12, color: THEME.muted }}>
                        @{post.author}
                      </span>
                      <strong style={{ fontSize: 14, color: THEME.accent }}>
                        {post.outfitName}
                      </strong>
                    </div>

                    {post.photos && post.photos.length > 0 && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                        {post.photos.map((photo, idx) => (
                          <img
                            key={idx}
                            src={photo}
                            alt={post.outfitName}
                            style={{
                              width: 58,
                              height: 58,
                              objectFit: "cover",
                              borderRadius: 8,
                              border: `1px solid ${THEME.border}`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <p style={{ fontSize: 13, color: THEME.ink, margin: 0 }}>{post.caption}</p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: 8,
                      borderTop: `1px solid ${THEME.border}`,
                    }}
                  >
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(post.tags || []).map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: THEME.surface,
                            border: `1px solid ${THEME.border}`,
                            color: THEME.muted,
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleLike(post.id)}
                      style={{
                        padding: "4px 10px",
                        borderRadius: 999,
                        border: `1px solid ${
                          post.liked ? THEME.accent : THEME.border
                        }`,
                        background: post.liked ? THEME.accentSoft : THEME.surface,
                        color: post.liked ? THEME.accent : THEME.ink,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      ♥ {post.likes}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
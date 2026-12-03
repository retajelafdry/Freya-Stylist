"use client";

import { useEffect, useState } from "react";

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

export default function HomePage() {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [message, setMessage] = useState("Checking session...");

  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Tops");
  const [itemColor, setItemColor] = useState("");
  const [itemBrand, setItemBrand] = useState("");
  const [itemImage, setItemImage] = useState("");
  const [outfitName, setOutfitName] = useState("");

  async function loadWorkspace() {
    try {
      const [wardrobeRes, outfitsRes] = await Promise.all([
        fetch("/api/wardrobe"),
        fetch("/api/outfits"),
      ]);

      if (wardrobeRes.status === 401 || outfitsRes.status === 401) {
        setAuthed(false);
        setMessage("Please sign in or create an account to open your wardrobe.");
        return;
      }

      const wardrobeData = await wardrobeRes.json();
      const outfitsData = await outfitsRes.json();

      setAuthed(true);
      setItems(wardrobeData.items || []);
      setOutfits(outfitsData.outfits || []);
      setMessage("Connected to Freya.");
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

      setPassword("");
      await loadWorkspace();
    } catch {
      setMessage("Network error while signing in.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthed(false);
    setItems([]);
    setOutfits([]);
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

  async function handleAddOutfit(e) {
    e.preventDefault();
    if (!outfitName.trim()) return;

    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: outfitName.trim(),
      }),
    });

    if (res.ok) {
      setOutfitName("");
      await loadWorkspace();
    } else {
      const data = await res.json();
      setMessage(data.error || "Could not create outfit.");
    }
  }

  return (
    <main style={{ maxWidth: 1020, margin: "40px auto", padding: "0 20px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ fontSize: 28 }}>Freya</h1>
          <p style={{ marginTop: 4, color: "#57534e" }}>{message}</p>
        </div>

        {authed && (
          <button
            onClick={handleLogout}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #d6d3d1",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            Log out
          </button>
        )}
      </header>

      {!authed ? (
        <section
          style={{
            maxWidth: 420,
            background: "#fff",
            padding: 24,
            borderRadius: 12,
            border: "1px solid #e7e5e4",
          }}
        >
          <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              onClick={() => setMode("login")}
              style={{
                flex: 1,
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #1c1917",
                background: mode === "login" ? "#1c1917" : "#fff",
                color: mode === "login" ? "#fff" : "#1c1917",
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
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #1c1917",
                background: mode === "register" ? "#1c1917" : "#fff",
                color: mode === "register" ? "#fff" : "#1c1917",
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
                style={{ padding: 10, borderRadius: 8, border: "1px solid #d6d3d1" }}
              />
            )}
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ padding: 10, borderRadius: 8, border: "1px solid #d6d3d1" }}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ padding: 10, borderRadius: 8, border: "1px solid #d6d3d1" }}
            />
            <button
              type="submit"
              style={{
                padding: 10,
                borderRadius: 8,
                border: "none",
                background: "#1c1917",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {mode === "register" ? "Create Account" : "Sign In"}
            </button>
          </form>
        </section>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 24 }}>
          <section
            style={{
              background: "#fff",
              padding: 20,
              borderRadius: 12,
              border: "1px solid #e7e5e4",
            }}
          >
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>
              Wardrobe ({items.length})
            </h2>

            <form
              onSubmit={handleAddItem}
              style={{ display: "grid", gap: 10, marginBottom: 18 }}
            >
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="text"
                  placeholder="Item name (e.g. Linen blazer)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  style={{
                    flex: 1,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #d6d3d1",
                  }}
                />
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #d6d3d1",
                  }}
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
                  placeholder="Color (e.g. Cream)"
                  value={itemColor}
                  onChange={(e) => setItemColor(e.target.value)}
                  style={{
                    flex: 1,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #d6d3d1",
                  }}
                />
                <input
                  type="text"
                  placeholder="Brand (e.g. Zara)"
                  value={itemBrand}
                  onChange={(e) => setItemBrand(e.target.value)}
                  style={{
                    flex: 1,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #d6d3d1",
                  }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <label
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px dashed #a8a29e",
                    cursor: "pointer",
                    fontSize: 14,
                    color: "#44403c",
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
                      borderRadius: 6,
                      border: "1px solid #e7e5e4",
                    }}
                  />
                )}

                <button
                  type="submit"
                  style={{
                    marginLeft: "auto",
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#1c1917",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Add Item
                </button>
              </div>
            </form>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                gap: 12,
              }}
            >
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid #e7e5e4",
                    borderRadius: 10,
                    overflow: "hidden",
                    background: "#fafaf9",
                  }}
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name || item.title}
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
                        color: "#a8a29e",
                        fontSize: 12,
                      }}
                    >
                      No photo
                    </div>
                  )}
                  <div style={{ padding: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {item.name || item.title}
                    </div>
                    <div style={{ fontSize: 12, color: "#78716c", marginTop: 2 }}>
                      {[item.category, item.color].filter(Boolean).join(" · ")}
                    </div>
                    {item.brand && (
                      <div style={{ fontSize: 12, color: "#57534e", marginTop: 2 }}>
                        {item.brand}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section
            style={{
              background: "#fff",
              padding: 20,
              borderRadius: 12,
              border: "1px solid #e7e5e4",
            }}
          >
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>
              Saved Outfits ({outfits.length})
            </h2>
            <form
              onSubmit={handleAddOutfit}
              style={{ display: "flex", gap: 8, marginBottom: 14 }}
            >
              <input
                type="text"
                placeholder="e.g. Friday dinner look"
                value={outfitName}
                onChange={(e) => setOutfitName(e.target.value)}
                style={{
                  flex: 1,
                  padding: 8,
                  borderRadius: 8,
                  border: "1px solid #d6d3d1",
                }}
              />
              <button
                type="submit"
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: "#1c1917",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                Save
              </button>
            </form>
            <ul style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
              {outfits.map((outfit) => (
                <li key={outfit.id}>{outfit.name || outfit.title}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
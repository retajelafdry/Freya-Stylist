"use client";

import { useEffect, useState } from "react";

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

  async function handleAddItem(e) {
    e.preventDefault();
    if (!itemName.trim()) return;

    const res = await fetch("/api/wardrobe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: itemName.trim(),
        category: itemCategory,
      }),
    });

    if (res.ok) {
      setItemName("");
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
    <main style={{ maxWidth: 880, margin: "40px auto", padding: "0 20px" }}>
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
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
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
            <form onSubmit={handleAddItem} style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <input
                type="text"
                placeholder="e.g. Cream linen blazer"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid #d6d3d1" }}
              />
              <select
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                style={{ padding: 8, borderRadius: 8, border: "1px solid #d6d3d1" }}
              >
                <option value="Tops">Tops</option>
                <option value="Bottoms">Bottoms</option>
                <option value="Outerwear">Outerwear</option>
                <option value="Shoes">Shoes</option>
                <option value="Accessories">Accessories</option>
              </select>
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
                Add
              </button>
            </form>
            <ul style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
              {items.map((item) => (
                <li key={item.id}>
                  {item.name || item.title} {item.category ? `— ${item.category}` : ""}
                </li>
              ))}
            </ul>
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
            <form onSubmit={handleAddOutfit} style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <input
                type="text"
                placeholder="e.g. Friday dinner look"
                value={outfitName}
                onChange={(e) => setOutfitName(e.target.value)}
                style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid #d6d3d1" }}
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
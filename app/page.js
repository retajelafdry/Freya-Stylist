"use client";

import { useEffect, useState } from "react";

export default function HomePage() {
  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [status, setStatus] = useState("Checking session...");

  useEffect(() => {
    async function loadData() {
      try {
        const [wardrobeRes, outfitsRes] = await Promise.all([
          fetch("/api/wardrobe"),
          fetch("/api/outfits"),
        ]);

        if (wardrobeRes.status === 401 || outfitsRes.status === 401) {
          setStatus("Signed out — connect your auth form to view wardrobe data.");
          return;
        }

        const wardrobeData = await wardrobeRes.json();
        const outfitsData = await outfitsRes.json();

        setItems(wardrobeData.items || []);
        setOutfits(outfitsData.outfits || []);
        setStatus("Connected to Freya database.");
      } catch {
        setStatus("Could not reach API routes.");
      }
    }

    loadData();
  }, []);

  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: "0 20px" }}>
      <h1>Freya Virtual Stylist</h1>
      <p style={{ marginTop: 8 }}>{status}</p>
      <p style={{ marginTop: 16 }}>
        Wardrobe items: <strong>{items.length}</strong> · Saved outfits:{" "}
        <strong>{outfits.length}</strong>
      </p>
    </main>
  );
}
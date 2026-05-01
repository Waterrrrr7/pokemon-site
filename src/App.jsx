import React, { useEffect, useMemo, useState } from "react";

const API = "https://api.tcgdex.net/v2/fr";

function normalize(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function fuzzyMatch(query, text) {
  const q = normalize(query);
  const t = normalize(text);

  if (!q) return true;
  if (t.includes(q)) return true;

  let index = 0;
  for (const char of t) {
    if (char === q[index]) index++;
    if (index === q.length) return true;
  }

  return false;
}

function CardImage({ card }) {
  const [hasError, setHasError] = useState(false);
  const showFallback = !card.image || hasError;

  if (showFallback) {
    return (
      <div
        style={{
          width: "100%",
          aspectRatio: "3 / 4",
          borderRadius: 10,
          background: "linear-gradient(145deg, #0f3d7a, #08224d)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontWeight: "bold",
          overflow: "hidden",
          boxShadow: "inset 0 0 25px rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            width: 82,
            height: 82,
            borderRadius: "50%",
            border: "9px solid #ef233c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            marginBottom: 14,
          }}
        >
          <div
            style={{
              width: 78,
              height: 9,
              background: "#ef233c",
              transform: "rotate(45deg)",
              borderRadius: 999,
            }}
          />
        </div>

        <div style={{ fontSize: 18, letterSpacing: 1 }}>NO IMAGE</div>
      </div>
    );
  }

  return (
    <img
      src={`${card.image}/high.webp`}
      alt={card.name}
      onError={() => setHasError(true)}
      style={{
        width: "100%",
        aspectRatio: "3 / 4",
        objectFit: "cover",
        borderRadius: 10,
      }}
    />
  );
}

export default function App() {
  const [cards, setCards] = useState([]);
  const [sets, setSets] = useState([]);
  const [search, setSearch] = useState("");
  const [extension, setExtension] = useState("");
  const [numero, setNumero] = useState("");
  const [selectedCard, setSelectedCard] = useState(null);

  useEffect(() => {
    async function loadData() {
      const cardsResponse = await fetch(`${API}/cards`);
      const setsResponse = await fetch(`${API}/sets`);

      const cardsData = await cardsResponse.json();
      const setsData = await setsResponse.json();

      setSets(setsData);

      const cardsWithSet = cardsData.map((card) => {
        const setId = card.id.split("-").slice(0, -1).join("-");
        const set = setsData.find((s) => s.id === setId);

        return {
          ...card,
          setId,
          setName: set?.name || setId,
        };
      });

      setCards(cardsWithSet);
    }

    loadData();
  }, []);

  const results = useMemo(() => {
    return cards
      .filter((card) => {
        const matchName = fuzzyMatch(search, card.name);
        const matchExtension = !extension || card.setId === extension;
        const matchNumero =
          !numero || String(card.localId).startsWith(String(numero));

        return matchName && matchExtension && matchNumero;
      })
      .slice(0, 100);
  }, [cards, search, extension, numero]);

  const suggestions = results.slice(0, 8);

  return (
    <div style={{ padding: "30px", fontFamily: "Arial" }}>
      <h1>Recherche de cartes Pokémon FR</h1>

      <input
        type="text"
        placeholder="Rechercher par nom : Dracaufeu, Pikachu..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ padding: 10, width: "100%", marginBottom: 10 }}
      />

      {search && (
        <div style={{ marginBottom: 15 }}>
          {suggestions.map((card) => (
            <button
              key={card.id}
              onClick={() => setSearch(card.name)}
              style={{ margin: 4, padding: 8 }}
            >
              {card.name}
            </button>
          ))}
        </div>
      )}

      <select
        value={extension}
        onChange={(e) => setExtension(e.target.value)}
        style={{ padding: 10, width: "100%", marginBottom: 10 }}
      >
        <option value="">Toutes les extensions</option>
        {sets.map((set) => (
          <option key={set.id} value={set.id}>
            {set.name}
          </option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Numéro dans l’extension : 25, 001..."
        value={numero}
        onChange={(e) => setNumero(e.target.value)}
        style={{ padding: 10, width: "100%", marginBottom: 20 }}
      />

      <p>{results.length} résultat(s)</p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 20,
        }}
      >
        {results.map((card) => (
          <div
            key={card.id}
            onClick={() => setSelectedCard(card)}
            style={{
              border: "1px solid #ddd",
              borderRadius: 12,
              padding: 10,
              cursor: "pointer",
              background: "white",
            }}
          >
            <CardImage card={card} />

            <h3>{card.name}</h3>
            <p>Extension : {card.setName}</p>
            <p>Numéro : {card.localId}</p>
          </div>
        ))}
      </div>

      {selectedCard && (
        <div
          onClick={() => setSelectedCard(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              padding: 20,
              borderRadius: 15,
              maxWidth: 400,
              width: "100%",
            }}
          >
            <button onClick={() => setSelectedCard(null)}>Fermer</button>

            <h2>{selectedCard.name}</h2>

            <CardImage card={selectedCard} />

            <p>Extension : {selectedCard.setName}</p>
            <p>Numéro : {selectedCard.localId}</p>
            <p>ID : {selectedCard.id}</p>
            <button
  onClick={() => {
    const searchText = `${selectedCard.name} ${selectedCard.localId} ${selectedCard.setName}`;
    const ebayUrl = `https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(
      searchText
    )}&LH_Sold=1&LH_Complete=1`;

    window.open(ebayUrl, "_blank");
  }}
  style={{
    marginTop: 15,
    padding: "10px 15px",
    background: "#1e3a8a",
    color: "white",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
  }}
>
  🔎 Dernières ventes eBay
</button>
<button
  onClick={() => {
    const searchText = `${selectedCard.name} ${selectedCard.localId} ${selectedCard.setName}`;

    const vintedUrl = `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(
      searchText
    )}&order=newest_first`;

    window.open(vintedUrl, "_blank");
  }}
  style={{
    marginTop: 10,
    padding: "10px 15px",
    background: "#09b1ba",
    color: "white",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
  }}
>
  🛍️ Annonces récentes Vinted
</button>
<button
  onClick={() => {
    const number = selectedCard.setTotal
      ? `${selectedCard.localId}/${selectedCard.setTotal}`
      : selectedCard.localId;

    const searchText = `${selectedCard.name} ${number}`;

    const url = `https://www.google.com/search?btnI=1&q=${encodeURIComponent(
      `site:cardmarket.com ${searchText}`
    )}`;

    window.open(url, "_blank");
  }}
  style={{
    marginTop: 10,
    padding: "10px 15px",
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
  }}
>
  💰 Ouvrir Cardmarket
</button>
          </div>
        </div>
      )}
    </div>
  );
}
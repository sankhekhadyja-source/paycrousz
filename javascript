checkoutButton.addEventListener("click", async () => {
  if (cart.length === 0) return;

  let total = cart.reduce((s, item) => s + item.price * item.qty, 0);
  let codeCommande = "RU-" + Math.floor(1000 + Math.random() * 9000);

  // On envoie à pay.php
  let response = await fetch("pay.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ total: total, commande: codeCommande })
  });

  let data = await response.json();
  // data.url = lien PayDunya
  if (data.url) {
    window.location.href = data.url; // On va payer
  } else {
    alert("Erreur paiement : " + data.message);
  }
});

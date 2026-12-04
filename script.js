
/* =================================
   CONFIGURATION DE RU TICKETS
================================= */

// Repas de démonstration.
// Les noms et les prix sont provisoires.
// Ils seront remplacés par les vrais repas
// et tarifs du restaurant universitaire.

const products = [
    {
        id: 1,
        name: "Petit-déjeuner",
        description: "Exemple de formule petit-déjeuner.",
        meal_type: "Petit-déjeuner",
        price: 50,
        emoji: "☕"
    },
    {
        id: 2,
        name: "Déjeuner ou dîner",
        description: "Exemple de repas de midi.",
        meal_type: "Déjeuner",
        price: 100,
        emoji: "🍛"
    },
    {
        id: 3,
        name: "Ticket médical",
        description: "Ticket pour les consultations médicales.",
        meal_type: "Santé",
        price: 50,
        emoji: "🏥"
    },
    {
        id: 4,
        name: "Ticket logement",
        description: "Paiement de la codification du logement universitaire.",
        meal_type: "Logement",
        price: 3000,
        emoji: "🛏️"
    }
];


/* =================================
   ELEMENTS HTML
================================= */

const productGrid = document.getElementById("productGrid");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");

const cartPanel = document.getElementById("cartPanel");
const overlay = document.getElementById("overlay");

const openCart = document.getElementById("openCart");
const closeCart = document.getElementById("closeCart");
const searchInput = document.getElementById("searchInput");
const checkoutButton = document.getElementById("checkoutButton");


/* =================================
   OUTILS
================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatPrice(price) {
    return new Intl.NumberFormat("fr-FR").format(price) + " FCFA";
}


/* =================================
   SAUVEGARDE DU PANIER
================================= */

const CART_STORAGE_KEY = "ruTicketsCart";

function loadCart() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(CART_STORAGE_KEY)
        );

        if (!Array.isArray(saved)) return [];

        return saved
            .map(item => {
                const id = Number(item.id);
                const quantity = Number.isInteger(item.quantity)
                    ? item.quantity
                    : Number(item.qty);

                return { id, quantity };
            })
            .filter(item =>
                Number.isInteger(item.id) &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                products.some(product => product.id === item.id)
            );

    } catch {
        return [];
    }
}

let cart = loadCart();

function saveCart() {
    localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart)
    );
}


/* =================================
   AFFICHAGE DES REPAS
================================= */

function displayProducts(list = products) {

    if (list.length === 0) {
        productGrid.innerHTML =
            "<p>Aucun repas trouvé.</p>";
        return;
    }

    productGrid.innerHTML = list.map(product => `
        <article class="product-card">

            <div class="product-image ${product.id === 1 || product.id === 2 ? "ticket-photo-wrapper" : ""}">
                ${product.id === 1
                    ? '<img class="ticket-photo" src="petit-dejeuner-ticket.jpg" alt="Ticket CROUSZ petit-déjeuner de 50 FCFA">'
                    : product.id === 2
                        ? '<img class="ticket-photo" src="dejeuner-ticket.jpg" alt="Ticket CROUSZ déjeuner et dîner de 100 FCFA">'
                        : escapeHTML(product.emoji)}
            </div>

            <div class="product-info">

                <h3>${escapeHTML(product.name)}</h3>

                <p>${escapeHTML(product.description)}</p>

                <div class="product-price">
                    ${formatPrice(product.price)}
                </div>

                <button
                    class="add-button"
                    data-add="${product.id}"
                >
                    + Ajouter à mes tickets
                </button>

            </div>

        </article>
    `).join("");
}


/* =================================
   AJOUTER UN REPAS
================================= */

function addToCart(id, quantity = 1) {

    const normalizedId = Number(id);
    const normalizedQuantity = Number(quantity);
    const product = products.find(item => item.id === normalizedId);

    if (!product || !Number.isInteger(normalizedQuantity) || normalizedQuantity <= 0) return;

    const existing = cart.find(item => item.id === normalizedId);

    if (existing) {
        existing.quantity += normalizedQuantity;
    } else {
        cart.push({
            id: normalizedId,
            quantity: normalizedQuantity
        });
    }

    saveCart();
    displayCart();
}


/* =================================
   MODIFIER LES QUANTITES
================================= */

function changeQuantity(id, change) {

    const item = cart.find(item => item.id === id);

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(item => item.id !== id);
    }

    saveCart();
    displayCart();
}


/* =================================
   AFFICHER MES TICKETS
================================= */

function displayCart() {

    let total = 0;
    let numberOfItems = 0;

    if (cart.length === 0) {

        cartItems.innerHTML =
            '<p class="empty-cart">Aucun repas sélectionné 🎫</p>';

    } else {

        cartItems.innerHTML = cart.map(item => {

            const product = products.find(
                product => product.id === item.id
            );

            if (!product) return "";

            const subtotal = product.price * item.quantity;

            total += subtotal;
            numberOfItems += item.quantity;

            return `
                <div class="cart-item">

                    <div>

                        <h4>${escapeHTML(product.name)}</h4>

                        <p>${formatPrice(subtotal)}</p>

                        <div class="quantity-controls">

                            <button
                                data-change="-1"
                                data-id="${item.id}"
                                aria-label="Diminuer la quantité"
                            >−</button>

                            <span>${item.quantity}</span>

                            <button
                                data-change="1"
                                data-id="${item.id}"
                                aria-label="Augmenter la quantité"
                            >+</button>

                        </div>

                    </div>

                    <span>${escapeHTML(product.emoji)}</span>

                </div>
            `;
        }).join("");
    }

    cartCount.textContent = numberOfItems;
    cartTotal.textContent = formatPrice(total);

    if (checkoutButton) {
        checkoutButton.disabled = cart.length === 0;
        checkoutButton.style.opacity = cart.length === 0 ? "0.5" : "1";
    }
}


/* =================================
   OUVRIR ET FERMER LE PANIER
================================= */

function showCart() {

    cartPanel.classList.add("active");
    overlay.classList.add("active");

    cartPanel.setAttribute("aria-hidden", "false");
}

function hideCart() {
    

    cartPanel.classList.remove("active");
    overlay.classList.remove("active");

    cartPanel.setAttribute("aria-hidden", "true");
}

openCart.addEventListener("click", showCart);
closeCart.addEventListener("click", hideCart);
overlay.addEventListener("click", hideCart);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") hideCart();
});


/* =================================
   EVENEMENTS DES REPAS
================================= */

productGrid.addEventListener("click", event => {

    const button = event.target.closest("[data-add]");

    if (!button) return;

    addToCart(Number(button.dataset.add));

    showCart();
});


/* =================================
   EVENEMENTS DU PANIER
================================= */

cartItems.addEventListener("click", event => {

    const button = event.target.closest("[data-change]");

    if (!button) return;

    changeQuantity(
        Number(button.dataset.id),
        Number(button.dataset.change)
    );
});


/* =================================
   RECHERCHE DES REPAS
================================= */

searchInput.addEventListener("input", () => {

    const search = searchInput.value
        .trim()
        .toLowerCase();

    const results = products.filter(product =>

        product.name.toLowerCase().includes(search) ||

        product.description.toLowerCase().includes(search) ||

        product.meal_type.toLowerCase().includes(search)
    );

    displayProducts(results);
});


/* =================================
   CONTINUER LA COMMANDE
================================= */

checkoutButton?.addEventListener("click", payer);


/* =================================
   DEMARRAGE DE RU TICKETS
================================= */

displayProducts();
displayCart();


// ===== BOUTON AJOUTER =====
// ===== BOUTONS STATIQUES "Ajouter au panier" dans index.HTML =====
function CartAddTo(nom, prix, idQte) {
  let input = document.getElementById(idQte);
  let qte = input ? parseInt(input.value) : 1;
  if (isNaN(qte) || qte <= 0) qte = 1;
  const names = {
    "Petit-Déjeuner": 1,
    "Déjeuner": 2,
    "Ticket médical": 3,
    "Ticket 🛒LOGEMENT": 4
  };
  const id = names[nom];
  if (!id) return;

  addToCart(id, qte);

  displayCart();
  alert(nom + " x " + qte + " ajouté au panier !");
}

async function payer() {
  const confirmation = document.getElementById("confirmation");

  if (cart.length === 0) {
    confirmation.textContent = "Ton panier est vide ! Ajoute d'abord un service.";
    return;
  }

  const nomInput = document.getElementById("nom");
  const telInput = document.getElementById("telephone");
  const carteEtudianteInput = document.getElementById("carteEtudiante");
  const moyenMobileSelect = document.getElementById("moyenMobile");
  const nom = nomInput ? nomInput.value.trim() : "";
  const tel = telInput ? telInput.value.trim() : "";
  const carteEtudiante = carteEtudianteInput ? carteEtudianteInput.value.trim() : "";
  const moyenMobile = moyenMobileSelect ? moyenMobileSelect.value : "";

  if (!nom || !tel) {
    confirmation.textContent = "Remplis ton nom et ton numéro avant de payer.";
    return;
  }

  if (!carteEtudiante) {
    confirmation.textContent = "Saisis ton numéro de carte étudiante avant de payer.";
    carteEtudianteInput?.focus();
    return;
  }

  if (!moyenMobile) {
    confirmation.textContent = "Choisis un moyen de paiement mobile.";
    moyenMobileSelect?.focus();
    return;
  }

  const codeCommande = "RU-" + Date.now().toString().slice(-8);
  checkoutButton.disabled = true;
  checkoutButton.textContent = "Redirection...";
  confirmation.textContent = "";

  try {
    const response = await fetch(new URL("backend/pay.php", window.location.href), {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({
        commande: codeCommande,
        items: cart.map(item => ({
          id: item.id,
          quantity: item.quantity
        })),
        customer: { name: nom, phone: tel, student_card_number: carteEtudiante },
        target_payment: moyenMobile
      })
    });

    const responseBody = await response.text();
    let data;
    try {
      data = JSON.parse(responseBody);
    } catch {
      throw new Error(`Le serveur a renvoyé une réponse invalide (HTTP ${response.status}).`);
    }

    const paymentUrl = data.payment_url || data.url || data.checkout_url;

    if (!response.ok || !paymentUrl) {
      throw new Error(data.error || `La demande a échoué (HTTP ${response.status}).`);
    }

    window.location.href = paymentUrl;
  } catch (error) {
    const message = error instanceof TypeError
      ? "Serveur de paiement inaccessible. Vérifie que le site est ouvert via WAMP/Apache et réessaie."
      : error.message;
    confirmation.textContent = "Erreur de paiement : " + message;
    checkoutButton.disabled = false;
    checkoutButton.textContent = "Payer maintenant";
  }
}
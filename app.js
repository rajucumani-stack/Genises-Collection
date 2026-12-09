
/* =========================================
   GENISES COLLECTION - FRONTEND APPLICATION
========================================= */


/* CONFIGURATION */

const API_URL = "https://script.google.com/macros/s/AKfycbzbpWNVwky4OWtF_ZYbuCzwzrKShLno5DOnMB5pjjKt-lwpKpciOzhiG0B3I7TLyIN2dA/exec";

const MERCHANT_WHATSAPP = "918920199743";

let products = [];
let cart = [];
let currentWhatsAppURL = "";


/* HELPER FUNCTIONS */

const $ = id => document.getElementById(id);


function money(value) {
  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
}


function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}


function salePrice(product) {
  return Math.round(
    product.price * (100 - product.discount)
  ) / 100;
}


/* =========================================
   LOAD PRODUCTS USING JSONP
========================================= */

function loadProducts() {

  const callbackName =
    "storeProducts_" + Date.now();

  const script = document.createElement("script");

  const timeout = setTimeout(() => {

    delete window[callbackName];
    script.remove();

    $("productsGrid").textContent =
      "Unable to load products. Please refresh.";

  }, 15000);


  window[callbackName] = function(result) {

    clearTimeout(timeout);

    delete window[callbackName];

    script.remove();

    if (!result || !result.success) {

      $("productsGrid").textContent =
        "Product loading failed.";

      return;
    }

    products = result.products || [];

    populateCategories();

    renderProducts();

  };


  script.onerror = function() {

    clearTimeout(timeout);

    delete window[callbackName];

    script.remove();

    $("productsGrid").textContent =
      "Connection error. Please refresh.";

  };


  script.src =
    `${API_URL}?action=products&callback=${callbackName}`;

  document.body.appendChild(script);

}


/* =========================================
   CATEGORY FILTER
========================================= */

function populateCategories() {

  const categories = [
    ...new Set(products.map(p => p.category))
  ];

  $("categoryFilter").innerHTML =
    '<option value="all">All Categories</option>' +

    categories.map(category => `
      <option value="${escapeHTML(category)}">
        ${escapeHTML(category)}
      </option>
    `).join("");

}


/* =========================================
   RENDER PRODUCTS
========================================= */

function renderProducts() {

  const search =
    $("searchInput").value.toLowerCase();

  const category =
    $("categoryFilter").value;

  const sort =
    $("sortFilter").value;


  let filtered = products.filter(product =>

    product.name.toLowerCase().includes(search) &&

    (category === "all" ||
      product.category === category)

  );


  if (sort === "low") {

    filtered.sort((a, b) =>
      salePrice(a) - salePrice(b)
    );

  }


  if (sort === "high") {

    filtered.sort((a, b) =>
      salePrice(b) - salePrice(a)
    );

  }


  $("productCount").textContent =
    `${filtered.length} Products`;


  $("productsGrid").innerHTML =

    filtered.map(product => `

      <article class="product-card">

        <div class="product-image">

          ${product.discount > 0
            ? `<span class="discount-badge">${product.discount}% OFF</span>`
            : ""
          }

          <img
            src="${escapeHTML(product.image)}"
            alt="${escapeHTML(product.name)}"
            loading="lazy"
            class="zoom-product-image"
            data-zoom-image="${escapeHTML(product.image)}"
            data-zoom-name="${escapeHTML(product.name)}"
          >

        </div>


        <div class="product-info">

          <small>${escapeHTML(product.category)}</small>

          <h3>${escapeHTML(product.name)}</h3>

          <p class="price">

            ₹${money(salePrice(product))}

            ${product.discount > 0
              ? `<span class="old-price">₹${money(product.price)}</span>`
              : ""
            }

          </p>


          <button
            class="add-button"
            data-product-id="${escapeHTML(product.id)}"
          >
            Add to Bag
          </button>

        </div>

      </article>

    `).join("") || "<p>No products found.</p>";

}


/* =========================================
   PRODUCT BUTTON EVENTS
========================================= */

$("productsGrid").addEventListener("click", event => {

  const button =
    event.target.closest("[data-product-id]");

  if (!button) return;

  addToCart(button.dataset.productId);

});


/* =========================================
   CART FUNCTIONS
========================================= */

function addToCart(id) {

  const product =
    products.find(p => p.id === id);

  if (!product) return;


  const existing =
    cart.find(item => item.id === id);


  if (existing) {

    if (existing.qty >= product.stock) {

      alert("Available stock limit reached.");

      return;

    }

    existing.qty++;

  } else {

    cart.push({
      id,
      qty: 1
    });

  }


  renderCart();

  $("cartPanel").classList.add("open");

}


function changeQty(id, amount) {

  const item =
    cart.find(p => p.id === id);

  const product =
    products.find(p => p.id === id);


  if (!item || !product) return;


  const nextQty = item.qty + amount;


  if (nextQty <= 0) {

    cart = cart.filter(p => p.id !== id);

  } else if (nextQty > product.stock) {

    alert("Available stock limit reached.");

  } else {

    item.qty = nextQty;

  }


  renderCart();

}


function cartTotal() {

  return cart.reduce((total, item) => {

    const product =
      products.find(p => p.id === item.id);

    return total +
      (product
        ? salePrice(product) * item.qty
        : 0
      );

  }, 0);

}


/* =========================================
   RENDER CART
========================================= */

function renderCart() {

  $("cartCount").textContent =

    cart.reduce(
      (sum, item) => sum + item.qty,
      0
    );


  $("cartTotal").textContent =
    money(cartTotal());


  $("cartItems").innerHTML =

    cart.map(item => {

      const product =
        products.find(p => p.id === item.id);

      if (!product) return "";


      return `

        <div class="cart-row">

          <div>

            <strong>${escapeHTML(product.name)}</strong>

            <p>
              ₹${money(salePrice(product))} × ${item.qty}
            </p>

          </div>


          <div>

            <button
              data-cart-id="${escapeHTML(item.id)}"
              data-change="-1"
            >
              −
            </button>

            ${item.qty}

            <button
              data-cart-id="${escapeHTML(item.id)}"
              data-change="1"
            >
              +
            </button>

          </div>

        </div>

      `;

    }).join("");

}


/* CART QUANTITY EVENTS */

$("cartItems").addEventListener("click", event => {

  const button =
    event.target.closest("[data-cart-id]");

  if (!button) return;


  changeQty(
    button.dataset.cartId,
    Number(button.dataset.change)
  );

});


/* =========================================
   OPEN / CLOSE CART
========================================= */

$("cartButton").onclick = () => {

  $("cartPanel").classList.add("open");

};


$("closeCart").onclick = () => {

  $("cartPanel").classList.remove("open");

};


/* =========================================
   FILTER EVENTS
========================================= */

$("searchInput").addEventListener(
  "input",
  renderProducts
);


$("categoryFilter").addEventListener(
  "change",
  renderProducts
);


$("sortFilter").addEventListener(
  "change",
  renderProducts
);


/* =========================================
   CHECKOUT
========================================= */

$("checkoutButton").onclick = () => {

  if (!cart.length) {

    alert("Your cart is empty.");

    return;

  }

  $("checkoutModal").classList.add("show");

};


$("closeCheckout").onclick = () => {

  $("checkoutModal").classList.remove("show");

};


/* =========================================
   PREPARE ORDER
========================================= */

$("checkoutForm").addEventListener("submit", event => {

  event.preventDefault();


  if (!cart.length) {

    alert("Your cart is empty.");

    return;

  }


  const formData =
    new FormData(event.target);


  const customer = {

    name: String(
      formData.get("name") || ""
    ).trim(),

    mobile: String(
      formData.get("mobile") || ""
    ).trim(),

    address: String(
      formData.get("address") || ""
    ).trim()

  };


  if (!customer.name || customer.name.length > 80) {

    $("checkoutError").textContent =
      "Please enter a valid name.";

    return;

  }


  if (!/^[+0-9()\-\s]{10,18}$/.test(customer.mobile)) {

    $("checkoutError").textContent =
      "Please enter a valid mobile number.";

    return;

  }


  if (!customer.address || customer.address.length > 500) {

    $("checkoutError").textContent =
      "Please enter a valid delivery address.";

    return;

  }


  const payload = {

    action: "order",

    customer,

    items: cart.map(item => ({

      id: item.id,

      qty: item.qty

    }))

  };


  $("placeOrder").disabled = true;

  $("placeOrder").textContent =
    "Submitting Order...";

  $("checkoutError").textContent = "";


  $("orderPayload").value =
    JSON.stringify(payload);


  $("orderTransport").action = API_URL;

  $("orderTransport").submit();

});


/* =========================================
   RECEIVE APPS SCRIPT RESPONSE
========================================= */

window.addEventListener("message", event => {

  // Only accept response from the order iframe

  if (
    event.source !==
    $("orderFrame").contentWindow
  ) {
    return;
  }


  if (
    !event.data ||
    event.data.type !== "STORE_ORDER_RESULT"
  ) {
    return;
  }


  const result = event.data.data;


  if (
    !result ||
    typeof result.success !== "boolean"
  ) {

    console.error(
      "Invalid order response:",
      result
    );

    return;

  }


  $("placeOrder").disabled = false;

  $("placeOrder").textContent =
    "Place Order";


  if (!result.success) {

    $("checkoutError").textContent =
      result.error || "Order submission failed.";

    return;

  }


  showOrderSuccess(result);

});


/* =========================================
   SUCCESS + WHATSAPP CLICK-TO-CHAT
========================================= */

function showOrderSuccess(order) {

  currentWhatsAppURL =
    order.whatsappUrl || "";


  $("successOrderId").textContent =
    order.orderId;


  const whatsappLink =
    $("whatsappLink");


  if (currentWhatsAppURL) {

    whatsappLink.href =
      currentWhatsAppURL;

    whatsappLink.hidden = false;

  } else {

    whatsappLink.removeAttribute("href");

    whatsappLink.hidden = true;

    console.error(
      "WhatsApp URL missing from server response."
    );

  }


  // Clear cart after successful order

  cart = [];

  renderCart();


  $("checkoutModal").classList.remove("show");

  $("cartPanel").classList.remove("open");


  $("checkoutForm").reset();

  $("checkoutError").textContent = "";


  $("successModal").classList.add("show");

}


/* SUCCESS MODAL CLOSE */

$("successClose").onclick = () => {

  $("successModal").classList.remove("show");

};


/* =========================================
   START APPLICATION
========================================= */

loadProducts();


/* =========================================
   PRODUCT IMAGE ZOOM - SINGLE IMAGE
========================================= */

const zoomModal = document.createElement("div");

zoomModal.id = "imageZoomModal";

zoomModal.className = "image-zoom-modal";


zoomModal.innerHTML = `

  <button
    class="zoom-close"
    aria-label="Close image"
  >
    &times;
  </button>

  <div class="zoom-content">

    <img
      id="zoomedProductImage"
      src=""
      alt=""
    >

    <h3 id="zoomedProductName"></h3>

  </div>

`;


document.body.appendChild(zoomModal);


/* OPEN ZOOM */

function openProductZoom(image) {

  $("zoomedProductImage").src =
    image.dataset.zoomImage;

  $("zoomedProductImage").alt =
    image.dataset.zoomName;

  $("zoomedProductName").textContent =
    image.dataset.zoomName;


  zoomModal.classList.add("active");

  document.body.style.overflow = "hidden";

}


/* CLOSE ZOOM */

function closeProductZoom() {

  zoomModal.classList.remove("active");

  document.body.style.overflow = "";

}


/* PRODUCT IMAGE CLICK */

$("productsGrid").addEventListener("click", event => {

  const image =
    event.target.closest(".zoom-product-image");

  if (!image) return;

  openProductZoom(image);

});


/* CLOSE BUTTON */

zoomModal.querySelector(".zoom-close")
  .addEventListener("click", closeProductZoom);


/* CLOSE OUTSIDE IMAGE */

zoomModal.addEventListener("click", event => {

  if (event.target === zoomModal) {

    closeProductZoom();

  }

});


/* ESCAPE KEY */

document.addEventListener("keydown", event => {

  if (
    event.key === "Escape" &&
    zoomModal.classList.contains("active")
  ) {

    closeProductZoom();

  }

});

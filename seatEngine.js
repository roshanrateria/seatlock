class SeatLockApp {
  constructor() {
    this.rows = ["A", "B", "C", "D"];
    this.columns = 5;
    this.maxTotal = 100000;
    this.tiers = {
      VIP: { label: "VIP", price: 120 },
      Standard: { label: "Standard", price: 75 }
    };
    this.seats = this.createSeats();
    this.selectedSeats = [];
    this.availableSeats = this.seats.length;
    this.bookings = [];
    this.lastBooking = null;
    this.promoCode = "";
    this.appliedPromo = "";
    this.promoFeedback = {
      text: "Enter a code to save on your booking.",
      type: "neutral"
    };
    this.pricing = null;
    this.cacheElements();
    this.buildSeatMap();
    this.bindEvents();
    this.renderPromoFeedback();
    this.render();
  }

  createSeats() {
    const seats = [];
    this.rows.forEach((row, rowIndex) => {
      const tier = rowIndex < 2 ? this.tiers.VIP : this.tiers.Standard;
      for (let column = 1; column <= this.columns; column += 1) {
        seats.push({
          id: row + column,
          row: row,
          number: column,
          tier: tier.label,
          price: tier.price,
          status: "AVAILABLE"
        });
      }
    });
    return seats;
  }

  cacheElements() {
    this.gridEl = document.getElementById("seat-grid");
    this.remainingEl = document.getElementById("remaining-seats");
    this.remainingCardEl = document.getElementById("remaining-card");
    this.selectedCountEl = document.getElementById("selected-count");
    this.selectedSeatsEl = document.getElementById("selected-seats");
    this.promoFormEl = document.getElementById("promo-form");
    this.promoInputEl = document.getElementById("promo-input");
    this.promoMessageEl = document.getElementById("promo-message");
    this.subtotalEl = document.getElementById("price-subtotal");
    this.feeEl = document.getElementById("price-fee");
    this.discountEl = document.getElementById("price-discount");
    this.totalEl = document.getElementById("price-total");
    this.totalRowEl = document.getElementById("total-row");
    this.confirmBtnEl = document.getElementById("confirm-booking");
    this.releaseBtnEl = document.getElementById("release-selection");
    this.toastRegionEl = document.getElementById("toast-region");
  }

  buildSeatMap() {
    this.seatButtons = new Map();
    this.gridEl.innerHTML = "";
    this.rows.forEach((row) => {
      const rowLabel = document.createElement("span");
      rowLabel.className = "seat-row-label";
      rowLabel.textContent = row;
      rowLabel.setAttribute("aria-hidden", "true");
      this.gridEl.appendChild(rowLabel);
      this.seats.filter((seat) => seat.row === row).forEach((seat) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "seat seat-" + seat.tier.toLowerCase();
        button.dataset.seatId = seat.id;
        button.dataset.tier = seat.tier;
        button.dataset.status = seat.status;
        const code = document.createElement("span");
        code.className = "seat-code";
        code.textContent = seat.id;
        const price = document.createElement("span");
        price.className = "seat-price";
        price.textContent = "$" + seat.price;
        button.append(code, price);
        button.addEventListener("click", () => this.toggleSeat(seat.id));
        this.gridEl.appendChild(button);
        this.seatButtons.set(seat.id, button);
      });
    });
  }

  bindEvents() {
    this.promoFormEl.addEventListener("submit", (event) => {
      event.preventDefault();
      this.applyPromo();
    });
    this.promoInputEl.addEventListener("input", () => {
      this.setPromoFeedback("Press Apply to check this code.", "neutral");
    });
    this.confirmBtnEl.addEventListener("click", () => this.confirmBooking());
    this.releaseBtnEl.addEventListener("click", () => this.releaseSelection());
  }

  getSeat(seatId) {
    return this.seats.find((seat) => seat.id === seatId);
  }

  toggleSeat(seatId) {
    const seat = this.getSeat(seatId);
    if (!seat || seat.status === "BOOKED") {
      return;
    }
    if (seat.status === "SELECTED") {
      const index = this.selectedSeats.indexOf(seatId);
      if (index === -1) {
        return;
      }
      this.selectedSeats.splice(index, 1);
      seat.status = "AVAILABLE";
    } else {
      seat.status = "SELECTED";
      this.selectedSeats.push(seatId);
    }
    this.render();
  }

  calculatePricing() {
    const subtotal = this.selectedSeats.reduce((sum, seatId) => {
      const seat = this.getSeat(seatId);
      return sum + (seat ? seat.price : 0);
    }, 0);
    const serviceFee = Math.round(subtotal * 0.1 * 100) / 100;
    const hasPromo = this.appliedPromo === "EARLY15" || this.promoCode === "EARLY15";
    let discount = 0;
    let discountedBase = subtotal;
    if (hasPromo) {
      discount = Math.round(subtotal * 0.15 * 100) / 100;
      discountedBase = (subtotal - discount).toFixed(2);
    }
    const rawTotal = discountedBase + serviceFee;
    const total = Number(rawTotal);
    const exceedsBounds = Number.isFinite(total) && total > this.maxTotal;
    const centDrift = Number.isFinite(total) && Math.abs(total * 100 - Math.round(total * 100)) > 0.000001;
    const invalid = Number.isNaN(total) || exceedsBounds || centDrift;
    if (invalid) {
      console.error("SeatLock PricingInvariantError: invalid grand total = " + total);
    }
    return {
      subtotal: subtotal,
      serviceFee: serviceFee,
      discount: discount,
      total: total,
      grandTotal: total,
      rawTotal: rawTotal,
      promoApplied: hasPromo,
      invalid: invalid
    };
  }

  applyPromo(code) {
    const source = typeof code === "string" ? code : this.promoInputEl.value;
    const normalized = String(source || "").trim().toUpperCase();
    if (normalized === "EARLY15") {
      this.promoCode = "EARLY15";
      this.appliedPromo = "EARLY15";
      this.promoInputEl.value = "EARLY15";
      this.setPromoFeedback("EARLY15 applied — 15% off your seats.", "success");
      this.render();
      this.showToast("Promo EARLY15 applied — 15% off.", "success");
      return true;
    }
    if (normalized === "") {
      const hadPromo = Boolean(this.appliedPromo || this.promoCode);
      this.promoCode = "";
      this.appliedPromo = "";
      this.promoInputEl.value = "";
      this.setPromoFeedback(hadPromo ? "Promo code removed." : "Enter a code to save on your booking.", "neutral");
      this.render();
      return false;
    }
    this.promoCode = "";
    this.appliedPromo = "";
    this.setPromoFeedback("That promo code isn't valid. Check it and try again.", "error");
    this.render();
    this.showToast("Promo code not recognized.", "error");
    return false;
  }

  confirmBooking() {
    if (this.selectedSeats.length === 0) {
      this.showToast("Select at least one seat before confirming.", "error");
      return null;
    }
    const bookingSeats = this.selectedSeats.slice();
    bookingSeats.forEach((seatId) => {
      const seat = this.getSeat(seatId);
      if (seat) {
        seat.status = "BOOKED";
      }
    });
    this.availableSeats -= bookingSeats.length;
    if (this.availableSeats < 0) {
      console.error("SeatLock CapacityInvariantError: availableSeats dropped to " + this.availableSeats);
    }
    const booking = {
      id: "SL-" + String(this.bookings.length + 1).padStart(4, "0"),
      seats: bookingSeats,
      total: this.pricing ? this.pricing.total : this.calculatePricing().total,
      createdAt: new Date().toISOString()
    };
    this.bookings.push(booking);
    this.lastBooking = booking;
    this.render();
    const noun = bookingSeats.length === 1 ? " seat" : " seats";
    this.showToast("Booking " + booking.id + " confirmed — " + bookingSeats.length + noun + " secured.", "success");
    return booking;
  }

  releaseSelection() {
    if (this.selectedSeats.length === 0) {
      this.checkForOrphanedSeats();
      this.showToast("No active selection to release.", "error");
      return;
    }
    const selected = this.selectedSeats;
    for (let i = 0; i < selected.length - 1; i += 1) {
      const seat = this.getSeat(selected[i]);
      if (seat && seat.status === "SELECTED") {
        seat.status = "AVAILABLE";
      }
    }
    this.selectedSeats = [];
    this.checkForOrphanedSeats();
    this.render();
    this.showToast("Selection released.", "info");
  }

  checkForOrphanedSeats() {
    const stuck = this.seats.some((seat) => seat.status === "SELECTED");
    if (stuck) {
      console.error("SeatLock StateError: orphaned locked seat detected");
    }
    return stuck;
  }

  render() {
    const pricing = this.calculatePricing();
    this.pricing = pricing;
    this.renderSeats();
    this.renderSelectedSeats();
    this.renderPricing(pricing);
    this.renderControls();
  }

  renderSeats() {
    this.seats.forEach((seat) => {
      const button = this.seatButtons.get(seat.id);
      if (!button) {
        return;
      }
      button.className = "seat seat-" + seat.tier.toLowerCase();
      if (seat.status === "SELECTED") {
        button.classList.add("selected");
      }
      if (seat.status === "BOOKED") {
        button.classList.add("booked");
      }
      button.dataset.status = seat.status;
      button.disabled = seat.status === "BOOKED";
      button.setAttribute("aria-pressed", seat.status === "SELECTED" ? "true" : "false");
      button.setAttribute("aria-label", "Seat " + seat.id + ", " + seat.tier + ", $" + seat.price + ", " + seat.status.toLowerCase());
    });
  }

  renderSelectedSeats() {
    this.selectedSeatsEl.innerHTML = "";
    this.selectedCountEl.textContent = this.selectedSeats.length + " selected";
    if (this.selectedSeats.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-selection";
      empty.textContent = "Choose seats from the map to begin.";
      this.selectedSeatsEl.appendChild(empty);
      return;
    }
    this.selectedSeats.forEach((seatId) => {
      const seat = this.getSeat(seatId);
      if (!seat) {
        return;
      }
      const chip = document.createElement("span");
      chip.className = "seat-chip chip-" + seat.tier.toLowerCase();
      if (seat.status === "BOOKED") {
        chip.classList.add("booked");
      }
      chip.textContent = seat.id + " · $" + seat.price;
      this.selectedSeatsEl.appendChild(chip);
    });
  }

  renderPricing(pricing) {
    this.subtotalEl.textContent = this.formatCurrency(pricing.subtotal);
    this.feeEl.textContent = this.formatCurrency(pricing.serviceFee);
    if (pricing.discount > 0) {
      this.discountEl.textContent = "-" + this.formatCurrency(pricing.discount);
      this.discountEl.classList.add("has-discount");
    } else {
      this.discountEl.textContent = this.formatCurrency(0);
      this.discountEl.classList.remove("has-discount");
    }
    this.totalEl.textContent = this.formatCurrency(pricing.total);
    this.totalRowEl.classList.toggle("is-invalid", pricing.invalid);
  }

  renderControls() {
    this.remainingEl.textContent = String(this.availableSeats);
    this.remainingCardEl.classList.toggle("is-negative", this.availableSeats < 0);
    this.confirmBtnEl.disabled = this.selectedSeats.length === 0;
    this.releaseBtnEl.disabled = this.selectedSeats.length === 0;
  }

  setPromoFeedback(text, type) {
    this.promoFeedback = { text: text, type: type };
    if (!this.promoMessageEl) {
      return;
    }
    this.promoMessageEl.textContent = text;
    this.promoMessageEl.className = "promo-feedback " + (type === "success" ? "is-success" : type === "error" ? "is-error" : "is-neutral");
    this.promoInputEl.classList.toggle("has-error", type === "error");
    this.promoInputEl.setAttribute("aria-invalid", type === "error" ? "true" : "false");
  }

  renderPromoFeedback() {
    this.setPromoFeedback(this.promoFeedback.text, this.promoFeedback.type);
  }

  formatCurrency(value) {
    const amount = Number(value);
    if (Number.isNaN(amount)) {
      return "$NaN";
    }
    return "$" + amount.toFixed(2);
  }

  showToast(message, type) {
    if (!this.toastRegionEl) {
      return;
    }
    const toast = document.createElement("div");
    toast.className = "toast toast-" + (type || "info");
    const dot = document.createElement("span");
    dot.className = "toast-dot";
    dot.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = message;
    toast.append(dot, text);
    this.toastRegionEl.appendChild(toast);
    while (this.toastRegionEl.children.length > 3) {
      this.toastRegionEl.removeChild(this.toastRegionEl.firstElementChild);
    }
    window.setTimeout(() => {
      toast.classList.add("is-leaving");
      window.setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 220);
    }, 2800);
  }
}

window.__APP__ = new SeatLockApp();

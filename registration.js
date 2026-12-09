"use strict";

const MIN_AGE = 16;
const MAX_AGE = 65;
const MAX_COMMENT_LENGTH = 200;

/* ------------------ Validation functions (pure) ------------------
   Each returns an error message, or "" when the value is valid.     */

function validateName(value) {
  // trim() makes a name with only spaces become an empty string.
  if (value.trim() === "") {
    return "Please enter the lead traveller's name (spaces alone are not accepted).";
  }
  return "";
}

function validateEmail(value) {
  const email = value.trim();
  if (email === "") {
    return "Please enter your email address.";
  }
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(email)) {
    return "Enter a valid email address, for example name@example.com.";
  }
  return "";
}

function validateAge(value) {
  const text = value.trim();
  if (text === "") {
    return "Please enter your age.";
  }
  const age = Number(text);
  if (!Number.isInteger(age)) {
    return "Age must be a whole number.";
  }
  if (age < MIN_AGE || age > MAX_AGE) {
    return "Age must be between " + MIN_AGE + " and " + MAX_AGE + ".";
  }
  return "";
}

// dateText is the value of a date input, in the form YYYY-MM-DD.
// today is passed in so the function can be tested with any date.
function validateDate(dateText, today) {
  if (dateText === "") {
    return "Please choose a preferred travel date.";
  }
  const parts = dateText.split("-");
  // Build a local date at midnight so the comparison ignores the time of day.
  const chosen = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(chosen.getTime())) {
    return "That date is not valid.";
  }
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (chosen < startOfToday) {
    return "The date cannot be earlier than today.";
  }
  return "";
}

function validateSelect(value) {
  if (value === "") {
    return "Please select a tour type.";
  }
  return "";
}

function validateCheckboxCount(count) {
  if (count < 1) {
    return "Choose at least one extra.";
  }
  return "";
}

function validateComments(length) {
  if (length > MAX_COMMENT_LENGTH) {
    return "Comments are too long by " + (length - MAX_COMMENT_LENGTH) + " characters.";
  }
  return "";
}

/* ------------------------------ DOM ------------------------------- */

if (typeof document !== "undefined") {
  const form = document.getElementById("inquiry-form");
  const commentsBox = document.getElementById("comments");
  const commentsCount = document.getElementById("comments-count");
  const confirmation = document.getElementById("confirmation");
  const confirmationIntro = document.getElementById("confirmation-intro");
  const confirmationList = document.getElementById("confirmation-list");

  // Show or clear an error beside a control.
  function setError(controlId, errorId, message) {
    const control = document.getElementById(controlId);
    const errorBox = document.getElementById(errorId);
    errorBox.textContent = message;
    if (control) {
      control.classList.toggle("invalid", message !== "");
      control.setAttribute("aria-invalid", message !== "" ? "true" : "false");
    }
  }

  function updateCommentCount() {
    const length = commentsBox.value.length;
    commentsCount.textContent = length + " / " + MAX_COMMENT_LENGTH;
    commentsCount.classList.toggle("over-limit", length > MAX_COMMENT_LENGTH);
  }

  function clearAllErrors() {
    const errorBoxes = document.querySelectorAll(".error-text");
    errorBoxes.forEach(function (box) {
      box.textContent = "";
    });
    const controls = document.querySelectorAll(".invalid");
    controls.forEach(function (control) {
      control.classList.remove("invalid");
      control.removeAttribute("aria-invalid");
    });
  }

  // Runs every check; returns true only when the whole form is valid.
  function validateForm() {
    const checkedExtras = document.querySelectorAll('input[type="checkbox"]:checked').length;
    const checks = [
      { id: "full-name", error: "full-name-error", message: validateName(document.getElementById("full-name").value) },
      { id: "email", error: "email-error", message: validateEmail(document.getElementById("email").value) },
      { id: "age", error: "age-error", message: validateAge(document.getElementById("age").value) },
      { id: "preferred-date", error: "preferred-date-error", message: validateDate(document.getElementById("preferred-date").value, new Date()) },
      { id: "project-type", error: "project-type-error", message: validateSelect(document.getElementById("project-type").value) },
      { id: "extra-design", error: "extras-error", message: validateCheckboxCount(checkedExtras) },
      { id: "comments", error: "comments-error", message: validateComments(commentsBox.value.length) }
    ];

    let firstInvalid = null;
    for (let i = 0; i < checks.length; i++) {
      setError(checks[i].id, checks[i].error, checks[i].message);
      if (checks[i].message !== "" && firstInvalid === null) {
        firstInvalid = checks[i].id;
      }
    }
    // The checkbox group shows its error text, but the first box should not look invalid on its own.
    document.getElementById("extra-design").classList.remove("invalid");

    if (firstInvalid !== null) {
      document.getElementById(firstInvalid).focus();
      return false;
    }
    return true;
  }

  function addSummaryRow(label, value) {
    const term = document.createElement("dt");
    term.textContent = label;
    const detail = document.createElement("dd");
    detail.textContent = value;
    confirmationList.appendChild(term);
    confirmationList.appendChild(detail);
  }

  function showConfirmation() {
    const name = document.getElementById("full-name").value.trim();
    const extras = [];
    document.querySelectorAll('input[type="checkbox"]:checked').forEach(function (box) {
      extras.push(box.value);
    });
    const contact = document.querySelector('input[name="contactMethod"]:checked');
    const comments = commentsBox.value.trim();

    confirmationIntro.textContent = "Thank you, " + name + ". Here is a summary of your booking inquiry:";
    confirmationList.textContent = "";
    addSummaryRow("Email", document.getElementById("email").value.trim());
    addSummaryRow("Age", String(Number(document.getElementById("age").value.trim())));
    addSummaryRow("Preferred travel date", document.getElementById("preferred-date").value);
    addSummaryRow("Tour type", document.getElementById("project-type").value);
    addSummaryRow("Contact method", contact ? contact.value : "Not chosen");
    addSummaryRow("Extras", extras.join(", "));
    addSummaryRow("Comments", comments === "" ? "(none)" : comments);
    confirmation.classList.remove("hidden");
    confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // input: live character count
  commentsBox.addEventListener("input", updateCommentCount);

  // submit: validate without reloading the page
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    confirmation.classList.add("hidden");
    if (validateForm()) {
      console.log("Inquiry form is valid.");
      showConfirmation();
    } else {
      console.log("Inquiry form has errors.");
    }
  });

  // change: remove an error as soon as the user fixes a dropdown or checkbox
  form.addEventListener("change", function (event) {
    if (event.target.id === "project-type") {
      setError("project-type", "project-type-error", validateSelect(event.target.value));
    } else if (event.target.type === "checkbox") {
      const count = document.querySelectorAll('input[type="checkbox"]:checked').length;
      setError("extra-design", "extras-error", validateCheckboxCount(count));
      document.getElementById("extra-design").classList.remove("invalid");
    }
  });

  // reset: clear errors, the summary and the character count
  form.addEventListener("reset", function () {
    clearAllErrors();
    confirmation.classList.add("hidden");
    confirmationList.textContent = "";
    confirmationIntro.textContent = "";
    commentsCount.textContent = "0 / " + MAX_COMMENT_LENGTH;
    commentsCount.classList.remove("over-limit");
  });
}

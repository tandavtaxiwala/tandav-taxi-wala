
/* =========================================
   TANDAV TAXI WALA
   MANAGER DASHBOARD
========================================= */

// Dashboard elements
const refreshButton = document.getElementById("refreshButton");
const logoutButton = document.getElementById("logoutButton");

const totalCount = document.getElementById("totalCount");
const pendingCount = document.getElementById("pendingCount");
const acceptedCount = document.getElementById("acceptedCount");
const rejectedCount = document.getElementById("rejectedCount");

const dashboardBody = document.querySelector("#dashboard .table-wrap tbody");
const bookingsBody = document.querySelector("#bookings .table-wrap tbody");

let allBookings = [];


/* =========================================
   SAFE HTML TEXT
========================================= */

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


/* =========================================
   DATE FORMAT
========================================= */

function formatDate(value) {
    if (!value) return "Not specified";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return safeText(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


/* =========================================
   BOOKING TYPE
========================================= */

function bookingTypeName(type) {
    const types = {
        cab: "Cab",
        multi_day: "Multi-Day Trip",
        self_drive: "Self-Drive Rental"
    };

    return types[type] || type || "Unknown";
}


/* =========================================
   STATUS DISPLAY
========================================= */

function statusName(status) {
    return safeText(status || "pending").toUpperCase();
}


/* =========================================
   LOAD MANAGER DETAILS
========================================= */

async function loadManagerDetails() {

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.replace("manager-login.html");
        return false;
    }

    const user = sessionData.session.user;

    const { data: manager, error } = await supabaseClient
        .from("manager_roles")
        .select("manager_name, role")
        .eq("user_id", user.id)
        .single();

    if (error || !manager) {
        await supabaseClient.auth.signOut();
        window.location.replace("manager-login.html");
        return false;
    }

    sessionStorage.setItem("managerName", manager.manager_name);
    sessionStorage.setItem("managerRole", manager.role);

    const welcomeHeading = document.querySelector(
        "#dashboard .panel-heading h2"
    );

    if (welcomeHeading) {
        welcomeHeading.textContent =
            `Welcome, ${manager.manager_name}`;
    }

    const subtitle = document.querySelector(".topbar .subtitle");

    if (subtitle) {
        subtitle.textContent =
            `TANDAV TAXI WALA | ${manager.role.replace("_", " ").toUpperCase()}`;
    }

    return true;
}


/* =========================================
   LOAD BOOKINGS
========================================= */

async function loadBookings() {

    if (dashboardBody) {
        dashboardBody.innerHTML =
            `<tr><td colspan="5" class="empty-message">Loading bookings...</td></tr>`;
    }

    if (bookingsBody) {
        bookingsBody.innerHTML =
            `<tr><td colspan="8" class="empty-message">Loading bookings...</td></tr>`;
    }

    const { data, error } = await supabaseClient
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Booking loading error:", error);

        const message =
            "Booking access is not configured yet. Manager database permissions are required.";

        if (dashboardBody) {
            dashboardBody.innerHTML =
                `<tr><td colspan="5" class="empty-message">${message}</td></tr>`;
        }

        if (bookingsBody) {
            bookingsBody.innerHTML =
                `<tr><td colspan="8" class="empty-message">${message}</td></tr>`;
        }

        return;
    }

    allBookings = data || [];

    updateStatistics();
    displayRecentBookings();
    displayAllBookings();
}


/* =========================================
   UPDATE STATISTICS
========================================= */

function updateStatistics() {

    const total = allBookings.length;

    const pending = allBookings.filter(
        booking => booking.status === "pending"
    ).length;

    const accepted = allBookings.filter(
        booking => booking.status === "accepted"
    ).length;

    const rejected = allBookings.filter(
        booking => booking.status === "rejected"
    ).length;

    totalCount.textContent = total;
    pendingCount.textContent = pending;
    acceptedCount.textContent = accepted;
    rejectedCount.textContent = rejected;
}


/* =========================================
   RECENT BOOKINGS
========================================= */

function displayRecentBookings() {

    if (!dashboardBody) return;

    const recentBookings = allBookings.slice(0, 5);

    if (recentBookings.length === 0) {
        dashboardBody.innerHTML =
            `<tr><td colspan="5" class="empty-message">No bookings found.</td></tr>`;
        return;
    }

    dashboardBody.innerHTML = recentBookings.map(booking => {

        const date = booking.journey_date || booking.start_date;

        return `
            <tr>
                <td>#${safeText(booking.id)}</td>
                <td>${safeText(booking.full_name)}</td>
                <td>${safeText(bookingTypeName(booking.booking_type))}</td>
                <td>${formatDate(date)}</td>
                <td>${statusName(booking.status)}</td>
            </tr>
        `;

    }).join("");
}


/* =========================================
   ALL BOOKINGS
========================================= */

function displayAllBookings() {

    if (!bookingsBody) return;

    if (allBookings.length === 0) {
        bookingsBody.innerHTML =
            `<tr><td colspan="8" class="empty-message">No bookings found.</td></tr>`;
        return;
    }

    bookingsBody.innerHTML = allBookings.map(booking => {

        const date = booking.journey_date || booking.start_date;

        return `
            <tr>
                <td>#${safeText(booking.id)}</td>
                <td>${safeText(booking.full_name)}</td>
                <td>${safeText(booking.phone)}</td>
                <td>${safeText(booking.pickup_location || "—")}</td>
                <td>${safeText(booking.destination || "—")}</td>
                <td>${safeText(bookingTypeName(booking.booking_type))}</td>
                <td>${formatDate(date)}</td>
                <td>${statusName(booking.status)}</td>
            </tr>
        `;

    }).join("");
}


/* =========================================
   REFRESH DASHBOARD
========================================= */

async function refreshDashboard() {

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "Loading...";
    }

    try {
        await loadBookings();
    } finally {
        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh";
        }
    }
}


/* =========================================
   LOGOUT
========================================= */

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (confirmLogout) {
            await managerLogout();
        }

    });

}


/* =========================================
   REFRESH BUTTON
========================================= */

if (refreshButton) {
    refreshButton.addEventListener("click", refreshDashboard);
}


/* =========================================
   START DASHBOARD
========================================= */

async function startDashboard() {

    const authorized = await loadManagerDetails();

    if (!authorized) return;

    await refreshDashboard();
}

startDashboard();

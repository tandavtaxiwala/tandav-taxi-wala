
/* =========================================
   TANDAV TAXI WALA
   MANAGER BOOKING ACTIONS
========================================= */

// Current manager information
function getCurrentManagerRole() {
    return sessionStorage.getItem("managerRole");
}

function getCurrentManagerName() {
    return sessionStorage.getItem("managerName");
}

// Check manager authentication
async function verifyManagerAccess() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        window.location.replace("manager-login.html");
        return false;
    }

    return true;
}

// Check whether current manager can approve/reject
function canApproveBookings() {
    return getCurrentManagerRole() === "manager_1";
}

// Show permission message
function showManagerMessage(message) {
    alert(message);
}

// Update booking status
async function updateBookingStatus(bookingId, newStatus) {

    const allowedStatuses = [
        "accepted",
        "rejected",
        "completed",
        "cancelled"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        showManagerMessage("Invalid booking status.");
        return false;
    }

    const authorized = await verifyManagerAccess();

    if (!authorized) return false;

    // Only Manager 1 can change booking status
    if (!canApproveBookings()) {
        showManagerMessage(
            "Permission denied. Only Manager 1 has final booking approval authority."
        );
        return false;
    }

    const confirmation = confirm(
        `Are you sure you want to mark booking #${bookingId} as ${newStatus.toUpperCase()}?`
    );

    if (!confirmation) return false;

    try {
        const { error } = await supabaseClient
            .from("bookings")
            .update({ status: newStatus })
            .eq("id", bookingId);

        if (error) throw error;

        showManagerMessage(
            `Booking #${bookingId} updated successfully.`
        );

        if (typeof refreshDashboard === "function") {
            await refreshDashboard();
        }

        return true;

    } catch (error) {
        console.error("Booking update error:", error);

        showManagerMessage(
            "Booking update failed. Database permissions may not be configured."
        );

        return false;
    }
}

// Manager 1 approval
async function acceptBooking(bookingId) {
    return updateBookingStatus(bookingId, "accepted");
}

// Manager 1 rejection
async function rejectBooking(bookingId) {
    return updateBookingStatus(bookingId, "rejected");
}

// Complete booking
async function completeBooking(bookingId) {
    return updateBookingStatus(bookingId, "completed");
}

// Cancel booking
async function cancelBooking(bookingId) {
    return updateBookingStatus(bookingId, "cancelled");
}

// Manager information
function getManagerInformation() {
    return {
        name: getCurrentManagerName(),
        role: getCurrentManagerRole(),
        canApprove: canApproveBookings()
    };
}

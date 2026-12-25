/* ==========================================
   TANDAV TAXI WALA
   SUPABASE CONNECTED WEBSITE
========================================== */

/* 1. SUPABASE CONNECTION */

const SUPABASE_URL = "https://gvilyskpijdtvhjbskkj.supabase.co";

const SUPABASE_KEY = "sb_publishable_MKx4cbg__UuyCsDk8jUsfA_hYqmT8wz";

let supabaseClient = null;

if (window.supabase) {
    supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
    console.log("TANDAV SUPABASE CONNECTED");
} else {
    console.error("Supabase library not loaded.");
}


/* 2. COMMON HELPERS */

function getValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
}

function showMessage(id, message, type = "success") {
    const element = document.getElementById(id);
    if (!element) return;

    element.textContent = message;
    element.className = `form-message ${type}`;
    element.style.display = "block";
}

function isValidPhone(phone) {
    return /^[6-9]\d{9}$/.test(phone);
}

function isValidDate(date) {
    if (!date) return false;

    const selected = new Date(date + "T00:00:00");
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    return !isNaN(selected.getTime()) && selected >= today;
}

function isValidDateRange(start, end) {
    if (!start || !end) return false;

    return new Date(end + "T00:00:00") >=
           new Date(start + "T00:00:00");
}

function calculateTripDays(start, end) {
    const startDate = new Date(start + "T00:00:00");
    const endDate = new Date(end + "T00:00:00");

    return Math.round(
        (endDate - startDate) / (1000 * 60 * 60 * 24)
    ) + 1;
}

function setLoading(form, loading) {
    const button = form.querySelector('button[type="submit"]');

    if (!button) return;

    if (loading) {
        button.dataset.originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Please Wait...";
    } else {
        button.disabled = false;
        button.textContent =
            button.dataset.originalText || "Submit";
    }
}


/* 3. SAVE BOOKING TO SUPABASE */

async function saveBooking(payload) {
    if (!supabaseClient) {
        throw new Error("Database connection nahi hua.");
    }

    const { error } = await supabaseClient
        .from("bookings")
        .insert([payload]);

    if (error) {
        console.error("SUPABASE ERROR:", error);
        throw new Error(error.message);
    }

    return true;
}


/* 4. CAB BOOKING - ONE WAY / ROUND TRIP */

const cabForm = document.getElementById("cabBookingForm");

if (cabForm) {
    cabForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = getValue("customerName");
        const phone = getValue("customerPhone");
        const pickup = getValue("pickup");
        const destination = getValue("destination");
        const journeyDate = getValue("journeyDate");
        const journeyTime = getValue("journeyTime");
        const tripType = getValue("tripType");
        const passengers = Number(getValue("passengers"));

        const messageId = "bookingMessage";

        if (!name || !phone || !pickup || !destination) {
            showMessage(messageId, "Please all required details bharein.", "error");
            return;
        }

        if (!isValidPhone(phone)) {
            showMessage(messageId, "Valid 10-digit mobile number enter karein.", "error");
            return;
        }

        if (!isValidDate(journeyDate)) {
            showMessage(messageId, "Valid journey date select karein.", "error");
            return;
        }

        if (!journeyTime || journeyTime < "06:00" || journeyTime > "19:00") {
            showMessage(messageId, "Booking time 6 AM se 7 PM ke beech hona chahiye.", "error");
            return;
        }

        if (!["One-Way", "Round Trip"].includes(tripType)) {
            showMessage(messageId, "Journey type select karein.", "error");
            return;
        }

        if (!Number.isInteger(passengers) || passengers < 1 || passengers > 7) {
            showMessage(messageId, "Valid passenger count select karein.", "error");
            return;
        }

        const bookingType =
            tripType === "Round Trip" ? "round_trip" : "one_way";

        const payload = {
            booking_type: bookingType,
            customer_name: name,
            phone: phone,
            pickup_location: pickup,
            drop_location: destination,
            pickup_date: journeyDate,
            pickup_time: journeyTime,
            trip_type: bookingType,
            passenger_count: passengers,
            status: "pending"
        };

        setLoading(cabForm, true);

        try {
            await saveBooking(payload);

            cabForm.reset();

            showMessage(
                messageId,
                "Booking request successfully submit ho gayi! Manager aapse contact karega.",
                "success"
            );

        } catch (error) {
            showMessage(messageId, "Booking failed: " + error.message, "error");
        } finally {
            setLoading(cabForm, false);
        }
    });
}


/* 5. MULTI-DAY TRIP */

const tripForm = document.getElementById("tripForm");

if (tripForm) {
    tripForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = getValue("tripName");
        const phone = getValue("tripPhone");
        const pickup = getValue("tripPickup");
        const destination = getValue("tripDestination");
        const startDate = getValue("tripStart");
        const endDate = getValue("tripEnd");
        const passengers = Number(getValue("tripPassengers"));
        const requirements = getValue("tripRequirements");

        const messageId = "tripMessage";

        if (!name || !phone || !pickup || !destination) {
            showMessage(messageId, "Please all required details bharein.", "error");
            return;
        }

        if (!isValidPhone(phone)) {
            showMessage(messageId, "Valid mobile number enter karein.", "error");
            return;
        }

        if (!isValidDate(startDate) ||
            !isValidDate(endDate) ||
            !isValidDateRange(startDate, endDate)) {
            showMessage(messageId, "Valid trip dates select karein.", "error");
            return;
        }

        if (!Number.isInteger(passengers) || passengers < 1 || passengers > 11) {
            showMessage(messageId, "Valid passenger count select karein.", "error");
            return;
        }

        const payload = {
            booking_type: "multi_day",
            customer_name: name,
            phone: phone,
            pickup_location: pickup,
            drop_location: destination,
            pickup_date: startDate,
            return_date: endDate,
            trip_days: calculateTripDays(startDate, endDate),
            passenger_count: passengers,
            message: requirements || null,
            status: "pending"
        };

        setLoading(tripForm, true);

        try {
            await saveBooking(payload);

            tripForm.reset();

            showMessage(
                messageId,
                "Multi-Day Trip request successfully submit ho gayi! Manager aapse contact karega.",
                "success"
            );

        } catch (error) {
            showMessage(messageId, "Booking failed: " + error.message, "error");
        } finally {
            setLoading(tripForm, false);
        }
    });
}


/* 6. SELF-DRIVE RENTAL */

const rentalForm = document.getElementById("selfDriveForm");

if (rentalForm) {
    rentalForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = getValue("rentalName");
        const phone = getValue("rentalPhone");
        const car = getValue("rentalCar");
        const pickup = getValue("rentalPickup");
        const startDate = getValue("rentalStart");
        const endDate = getValue("rentalEnd");
        const requirements = getValue("rentalRequirements");

        const messageId = "rentalMessage";

        if (!name || !phone || !car || !pickup) {
            showMessage(messageId, "Please all required details bharein.", "error");
            return;
        }

        if (!isValidPhone(phone)) {
            showMessage(messageId, "Valid mobile number enter karein.", "error");
            return;
        }

        if (!isValidDate(startDate) ||
            !isValidDate(endDate) ||
            !isValidDateRange(startDate, endDate)) {
            showMessage(messageId, "Valid rental dates select karein.", "error");
            return;
        }

        const payload = {
            booking_type: "self_drive",
            customer_name: name,
            phone: phone,
            pickup_location: pickup,
            rental_vehicle_type: car,
            rental_start_date: startDate,
            rental_end_date: endDate,
            message: requirements || null,
            status: "pending"
        };

        setLoading(rentalForm, true);

        try {
            await saveBooking(payload);

            rentalForm.reset();

            showMessage(
                messageId,
                "Self-Drive request successfully submit ho gayi! Manager aapse contact karega.",
                "success"
            );

        } catch (error) {
            showMessage(messageId, "Booking failed: " + error.message, "error");
        } finally {
            setLoading(rentalForm, false);
        }
    });
}


/* 7. FOOTER YEAR */

const yearElement = document.getElementById("currentYear");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


/* 8. MOBILE NAVIGATION */

const navLinks = document.querySelectorAll(".nav-links a");

navLinks.forEach(link => {
    link.addEventListener("click", function() {
        const menu = document.querySelector(".nav-links");

        if (menu) {
            menu.classList.remove("active");
        }
    });
});


/* 9. INITIAL STATUS */

console.log("TANDAV TAXI WALA WEBSITE LOADED");

console.log(
    "Supabase:",
    supabaseClient ? "Connected" : "Not Connected"
);
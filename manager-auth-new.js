```javascript
"use strict";

console.log("TANDAV AUTH SYSTEM STARTED");

(async function () {
    const SUPABASE_URL = "https://gvilyskpijdtvhjbskkj.supabase.co";
    const SUPABASE_KEY = "sb_publishable_MKx4cbg__UuyCsDk8jUsfA_hYqmT8wz";

    const form = document.getElementById("managerLoginForm");
    const button = document.getElementById("loginButton");
    const message = document.getElementById("loginMessage");

    if (!window.supabase) {
        message.textContent = "Supabase library not loaded.";
        return;
    }

    const client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        button.disabled = true;
        button.textContent = "Logging in...";
        message.textContent = "Checking credentials...";

        try {
            const email = document.getElementById("managerEmail").value.trim();
            const password = document.getElementById("managerPassword").value;

            const { data, error } = await client.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            const { data: manager, error: dbError } = await client
                .from("managers")
                .select("name,email,role,user_id")
                .eq("user_id", data.user.id)
                .maybeSingle();

            if (dbError) throw dbError;

            if (!manager) {
                await client.auth.signOut();
                throw new Error("Manager record not found.");
            }

            if (!["manager1_final_approval", "manager2"].includes(manager.role)) {
                await client.auth.signOut();
                throw new Error("Invalid manager role.");
            }

            sessionStorage.setItem("managerName", manager.name);
            sessionStorage.setItem("managerRole", manager.role);

            message.textContent = "Login successful!";

            window.location.href = "manager-dashboard.html";

        } catch (error) {
            console.error("Manager Login:", error);
            message.textContent = error.message;
            button.disabled = false;
            button.textContent = "Login";
        }
    });
})();
```
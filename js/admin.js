// Admin layout elements

const adminLayout = document.getElementById("admin-layout");
const adminLoading = document.getElementById("admin-loading");

const logoutButton = document.getElementById("logout-button");

const sidebarToggle = document.getElementById("sidebar-toggle");
const adminSidebar = document.getElementById("admin-sidebar");


// Verify administrator access

async function requireAdmin() {

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {

        window.location.replace("login.html");

        return null;

    }

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admins")
            .select("user_id, full_name, role")
            .eq("user_id", data.user.id)
            .maybeSingle();

    if (adminError) {
        throw adminError;
    }

    if (!admin) {

        await supabaseClient.auth.signOut();

        window.location.replace("login.html");

        return null;

    }

    return admin;

}


// Get today's local date

function getAdminToday() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1)
        .padStart(2, "0");

    const day = String(today.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// Retrieve dashboard statistics

async function loadDashboardStats() {

    const message =
        document.getElementById("dashboard-message");

    try {

        const results = await Promise.all([

            // Total events

            supabaseClient
                .from("events")
                .select("id", {
                    count: "exact",
                    head: true
                }),


            // Upcoming published events

            supabaseClient
                .from("events")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .gte("event_date", getAdminToday())
                .eq("is_published", true),


            // Total announcements

            supabaseClient
                .from("announcements")
                .select("id", {
                    count: "exact",
                    head: true
                }),


            // Published events

            supabaseClient
                .from("events")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("is_published", true),


            // Total attendance records

            supabaseClient
                .from("attendance_records")
                .select("id", {
                    count: "exact",
                    head: true
                }),


            // Active attendance sessions

            supabaseClient
                .from("attendance_sessions")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("is_active", true)
                .gt("expires_at", new Date().toISOString())

        ]);


        results.forEach(result => {

            if (result.error) {

                throw result.error;

            }

        });


        // Retrieve attendance data with pagination

        const uniqueStudents = new Set();

        const trackedEvents = new Set();

        const pageSize = 500;

        let start = 0;


        while (true) {

            const { data, error } = await supabaseClient

                .from("attendance_records")

                .select("student_id, event_id")

                .order("id", { ascending: true })

                .range(start, start + pageSize - 1);


            if (error) {

                throw error;

            }


            data.forEach(record => {

                uniqueStudents.add(record.student_id);

                trackedEvents.add(record.event_id);

            });


            if (data.length < pageSize) {

                break;

            }


            start += pageSize;

        }


        // Display statistics

        document.getElementById("total-events")
            .textContent = results[0].count ?? 0;


        document.getElementById("upcoming-count")
            .textContent = results[1].count ?? 0;


        document.getElementById("total-announcements")
            .textContent = results[2].count ?? 0;


        document.getElementById("published-events")
            .textContent = results[3].count ?? 0;


        document.getElementById("total-check-ins")
            .textContent = results[4].count ?? 0;


        document.getElementById("active-sessions")
            .textContent = results[5].count ?? 0;


        document.getElementById("unique-students")
            .textContent = uniqueStudents.size;


        document.getElementById("tracked-events")
            .textContent = trackedEvents.size;


        message.hidden = true;


    } catch (error) {

        console.error(
            "Failed to load dashboard statistics:",
            error
        );

        message.textContent =
            "Unable to load dashboard statistics.";

        message.hidden = false;

    }

}


// Logout functionality

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    logoutButton.textContent = "Logging out...";

    try {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.replace("login.html");

    } catch (error) {

        console.error("Logout failed:", error);

        alert("Unable to log out. Please try again.");

        logoutButton.disabled = false;

        logoutButton.textContent = "Logout";

    }

});


// Mobile sidebar

function closeSidebar() {

    adminSidebar.classList.remove("active");

    sidebarToggle.setAttribute("aria-expanded", "false");

}

sidebarToggle.addEventListener("click", () => {

    const isOpen = adminSidebar.classList.toggle("active");

    sidebarToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );

});

document.addEventListener("click", event => {

    if (
        !adminSidebar.contains(event.target) &&
        !sidebarToggle.contains(event.target)
    ) {

        closeSidebar();

    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeSidebar();
    }

});

window.addEventListener("resize", () => {

    if (window.innerWidth > 768) {
        closeSidebar();
    }

});


// Initialize dashboard

async function initializeDashboard() {

    try {

        const admin = await requireAdmin();

        if (!admin) {
            return;
        }

        document.getElementById("admin-name").textContent =
            admin.full_name;

        const welcomeName = document.getElementById("welcome-name");

        if (welcomeName) {
            welcomeName.textContent =
                admin.full_name.trim().split(/\s+/)[0];
        }


        // Show owner-only navigation links

        document.querySelectorAll("[data-owner-only]")
            .forEach(link => {

                link.hidden = admin.role !== "owner";

            });


        // Display administrator layout

        adminLoading.hidden = true;

        adminLayout.hidden = false;


        // Notify page-specific JavaScript

        document.dispatchEvent(
            new CustomEvent("admin-ready", {
                detail: admin
            })
        );


        // Load statistics only on the dashboard

        if (document.getElementById("total-events")) {
            await loadDashboardStats();
        }

    } catch (error) {

        console.error("Dashboard initialization failed:", error);

        adminLayout.hidden = true;

        adminLoading.hidden = false;

        adminLoading.textContent =
            "Unable to verify access. Please refresh or return to the login page.";

    }

}

initializeDashboard();
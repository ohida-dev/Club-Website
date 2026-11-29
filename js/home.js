const upcomingEvents = document.getElementById("upcoming-events");

const latestAnnouncements = document.getElementById("latest-announcements");


// Announcement category icons

const categoryIcons = {
    general: "📢",
    events: "📅",
    community: "👥",
    important: "⚠️"
};


// Get today's local date

function getToday() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Format event dates

function formatEventDate(date) {

    return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}


// Format event times

function formatEventTime(time) {

    return time ? time.slice(0, 5) : "";
}


// Format announcement dates

function formatAnnouncementDate(date) {

    return new Date(date).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}


// Display empty or error messages

function showMessage(container, message) {

    const paragraph = document.createElement("p");

    paragraph.className = "home-message";

    paragraph.textContent = message;

    container.replaceChildren(paragraph);
}


// Render upcoming events

function renderUpcomingEvents(events) {

    upcomingEvents.replaceChildren();

    if (events.length === 0) {

        showMessage(
            upcomingEvents,
            "No upcoming events yet. Stay tuned!"
        );

        return;
    }

    events.forEach(event => {

        const card = document.createElement("article");

        card.className = "event-card";

        card.innerHTML = `
            <div class="event-image">
                <span></span>
            </div>

            <div class="event-content">

                <span class="event-date"></span>

                <h3></h3>

                <p></p>

                <a href="events.html" class="event-link">
                    View Events &rarr;
                </a>

            </div>
        `;


        // Display event image or emoji

        const imageContainer = card.querySelector(".event-image");

        if (event.image_url) {

            const image = document.createElement("img");

            image.src = event.image_url;
            image.alt = event.title;
            image.loading = "lazy";

            imageContainer.replaceChildren(image);

        } else {

            imageContainer.querySelector("span").textContent =
                event.icon || "📅";
        }


        // Display event date and time

        const formattedDate = formatEventDate(event.event_date);

        const formattedTime = formatEventTime(event.event_time);

        card.querySelector(".event-date").textContent =
            formattedDate +
            (formattedTime ? " · " + formattedTime : "");


        // Display remaining event information

        card.querySelector("h3").textContent =
            event.title;

        card.querySelector("p").textContent =
            event.description;

        upcomingEvents.appendChild(card);

    });
}


// Render latest announcements

function renderLatestAnnouncements(announcements) {

    latestAnnouncements.replaceChildren();

    if (announcements.length === 0) {

        showMessage(
            latestAnnouncements,
            "No announcements yet. Check back soon!"
        );

        return;
    }

    announcements.forEach(announcement => {

        const card = document.createElement("article");

        card.className = "announcement-card";

        card.innerHTML = `
            <div class="announcement-icon"></div>

            <div class="announcement-content">

                <div class="announcement-meta">

                    <span class="announcement-category"></span>

                    <time></time>

                </div>

                <h3></h3>

                <p></p>

            </div>
        `;

        card.querySelector(".announcement-icon").textContent =
            categoryIcons[announcement.category] || "📢";

        card.querySelector(".announcement-category").textContent =
            announcement.category.charAt(0).toUpperCase()
            + announcement.category.slice(1);

        const timeElement = card.querySelector("time");

        timeElement.textContent =
            formatAnnouncementDate(announcement.created_at);

        timeElement.dateTime =
            announcement.created_at;

        card.querySelector("h3").textContent =
            announcement.title;

        card.querySelector("p").textContent =
            announcement.description;

        latestAnnouncements.appendChild(card);

    });
}


// Retrieve upcoming events from Supabase

async function loadUpcomingEvents() {

    showMessage(upcomingEvents, "Loading events...");

    try {

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("is_published", true)
            .gte("event_date", getToday())
            .order("event_date", { ascending: true })
            .limit(3);

        if (error) {
            throw error;
        }

        renderUpcomingEvents(data || []);

    } catch (error) {

        console.error("Failed to load upcoming events:", error);

        showMessage(
            upcomingEvents,
            "Unable to load events. Please try again later."
        );
    }
}


// Retrieve latest announcements from Supabase

async function loadLatestAnnouncements() {

    showMessage(latestAnnouncements, "Loading announcements...");

    try {

        const { data, error } = await supabaseClient
            .from("announcements")
            .select("*")
            .eq("is_published", true)
            .order("created_at", { ascending: false })
            .limit(3);

        if (error) {
            throw error;
        }

        renderLatestAnnouncements(data || []);

    } catch (error) {

        console.error("Failed to load announcements:", error);

        showMessage(
            latestAnnouncements,
            "Unable to load announcements. Please try again later."
        );
    }
}


// Load homepage content

loadUpcomingEvents();

loadLatestAnnouncements();
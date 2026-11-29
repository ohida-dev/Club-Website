// Announcement management elements

const adminAnnouncementsList =
    document.getElementById("admin-announcements-list");

const adminAnnouncementSearch =
    document.getElementById("admin-announcement-search");

const announcementDialog =
    document.getElementById("announcement-dialog");

const announcementForm =
    document.getElementById("announcement-form");

const announcementTitle =
    document.getElementById("announcement-title");

const announcementDescription =
    document.getElementById("announcement-description");

const announcementCategory =
    document.getElementById("announcement-category");

const announcementPublished =
    document.getElementById("announcement-published");

const announcementMessage =
    document.getElementById("announcement-message");

const announcementFormMessage =
    document.getElementById("announcement-form-message");

const saveAnnouncementButton =
    document.getElementById("save-announcement");


let adminAnnouncements = [];

let editingAnnouncementId = null;

let savingAnnouncement = false;


// Category icons

const announcementIcons = {
    general: "📢",
    events: "📅",
    community: "👥",
    important: "⚠️"
};


// Display feedback messages

function showAnnouncementMessage(element, message, type) {

    element.textContent = message;

    element.className = `message-${type}`;

}


// READ: Retrieve all announcements

async function loadAdminAnnouncements() {

    try {

        const { data, error } = await supabaseClient
            .from("announcements")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        adminAnnouncements = data || [];

        renderAdminAnnouncements();

    } catch (error) {

        console.error("Failed to load announcements:", error);

        adminAnnouncementsList.textContent =
            "Unable to load announcements. Please refresh.";

    }

}


// Render announcements

function renderAdminAnnouncements() {

    const search = adminAnnouncementSearch.value
        .trim()
        .toLowerCase();

    const filteredAnnouncements =
        adminAnnouncements.filter(announcement =>

            announcement.title.toLowerCase().includes(search) ||

            announcement.description.toLowerCase().includes(search)

        );

    adminAnnouncementsList.replaceChildren();

    if (filteredAnnouncements.length === 0) {

        adminAnnouncementsList.textContent =
            "No announcements found.";

        return;

    }

    filteredAnnouncements.forEach(announcement => {

        const card = document.createElement("article");

        card.className = "management-card";

        card.innerHTML = `

            <div class="management-info">

                <div class="management-icon"></div>

                <div class="management-details">

                    <h3></h3>

                    <p></p>

                    <span class="publish-status"></span>

                </div>

            </div>

            <div class="management-actions">

                <button class="management-secondary-btn edit-announcement">
                    Edit
                </button>

                <button class="management-secondary-btn toggle-announcement">
                </button>

                <button class="management-delete-btn delete-announcement">
                    Delete
                </button>

            </div>

        `;


        // Display announcement information

        card.querySelector(".management-icon").textContent =
            announcementIcons[announcement.category] || "📢";

        card.querySelector("h3").textContent =
            announcement.title;


        const formattedDate = new Date(
            announcement.created_at
        ).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });


        const category =
            announcement.category.charAt(0).toUpperCase() +
            announcement.category.slice(1);


        card.querySelector("p").textContent =
            `${category} · ${formattedDate}`;


        // Publication status

        const status = card.querySelector(".publish-status");

        status.textContent =
            announcement.is_published ? "Published" : "Draft";

        status.classList.add(
            announcement.is_published ? "published" : "draft"
        );


        // Management buttons

        const editButton =
            card.querySelector(".edit-announcement");

        const toggleButton =
            card.querySelector(".toggle-announcement");

        const deleteButton =
            card.querySelector(".delete-announcement");


        toggleButton.textContent =
            announcement.is_published ? "Unpublish" : "Publish";


        editButton.addEventListener("click", () => {

            openAnnouncementForm(announcement);

        });


        toggleButton.addEventListener("click", () => {

            toggleAnnouncementPublication(
                announcement,
                toggleButton
            );

        });


        deleteButton.addEventListener("click", () => {

            deleteAdminAnnouncement(
                announcement,
                deleteButton
            );

        });


        adminAnnouncementsList.appendChild(card);

    });

}


// Open create or edit form

function openAnnouncementForm(announcement = null) {

    announcementForm.reset();

    announcementFormMessage.textContent = "";

    editingAnnouncementId =
        announcement ? announcement.id : null;


    document.getElementById(
        "announcement-form-title"
    ).textContent = announcement
        ? "Edit Announcement"
        : "Create Announcement";


    if (announcement) {

        announcementTitle.value =
            announcement.title;

        announcementDescription.value =
            announcement.description;

        announcementCategory.value =
            announcement.category;

        announcementPublished.checked =
            announcement.is_published;

    } else {

        announcementCategory.value = "general";

        announcementPublished.checked = false;

    }

    announcementDialog.showModal();

}


// Close announcement form

function closeAnnouncementForm() {

    if (!savingAnnouncement) {

        announcementDialog.close();

    }

}


document.getElementById("new-announcement-button")
    .addEventListener("click", () => openAnnouncementForm());


document.getElementById("close-announcement-dialog")
    .addEventListener("click", closeAnnouncementForm);


document.getElementById("cancel-announcement")
    .addEventListener("click", closeAnnouncementForm);


announcementDialog.addEventListener("cancel", event => {

    if (savingAnnouncement) {

        event.preventDefault();

    }

});


// CREATE and UPDATE: Save announcement

announcementForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (savingAnnouncement) {
        return;
    }


    const announcementData = {

        title: announcementTitle.value.trim(),

        description: announcementDescription.value.trim(),

        category: announcementCategory.value,

        is_published: announcementPublished.checked

    };


    if (
        !announcementData.title ||
        !announcementData.description
    ) {

        showAnnouncementMessage(
            announcementFormMessage,
            "Please complete all required fields.",
            "error"
        );

        return;

    }


    savingAnnouncement = true;

    saveAnnouncementButton.disabled = true;

    saveAnnouncementButton.textContent = "Saving...";


    try {

        let result;


        if (editingAnnouncementId) {

            result = await supabaseClient
                .from("announcements")
                .update(announcementData)
                .eq("id", editingAnnouncementId)
                .select("id")
                .single();

        } else {

            result = await supabaseClient
                .from("announcements")
                .insert(announcementData)
                .select("id")
                .single();

        }


        if (result.error) {
            throw result.error;
        }


        showAnnouncementMessage(

            announcementMessage,

            editingAnnouncementId
                ? "Announcement updated successfully."
                : "Announcement created successfully.",

            "success"

        );


        announcementDialog.close();

        await loadAdminAnnouncements();


    } catch (error) {

        console.error("Failed to save announcement:", error);

        showAnnouncementMessage(
            announcementFormMessage,
            "Unable to save announcement. Please try again.",
            "error"
        );


    } finally {

        savingAnnouncement = false;

        saveAnnouncementButton.disabled = false;

        saveAnnouncementButton.textContent =
            "Save Announcement";

    }

});


// UPDATE: Publish or unpublish announcement

async function toggleAnnouncementPublication(
    announcement,
    button
) {

    button.disabled = true;


    try {

        const { error } = await supabaseClient
            .from("announcements")
            .update({
                is_published: !announcement.is_published
            })
            .eq("id", announcement.id)
            .select("id")
            .single();


        if (error) {
            throw error;
        }


        showAnnouncementMessage(

            announcementMessage,

            announcement.is_published
                ? "Announcement unpublished successfully."
                : "Announcement published successfully.",

            "success"

        );


        await loadAdminAnnouncements();


    } catch (error) {

        console.error("Publication update failed:", error);

        showAnnouncementMessage(
            announcementMessage,
            "Unable to update publication status.",
            "error"
        );


    } finally {

        button.disabled = false;

    }

}


// DELETE: Remove announcement

async function deleteAdminAnnouncement(
    announcement,
    button
) {

    const confirmed = confirm(
        `Are you sure you want to delete "${announcement.title}"? This cannot be undone.`
    );


    if (!confirmed) {
        return;
    }


    button.disabled = true;


    try {

        const { error } = await supabaseClient
            .from("announcements")
            .delete()
            .eq("id", announcement.id)
            .select("id")
            .single();


        if (error) {
            throw error;
        }


        showAnnouncementMessage(
            announcementMessage,
            "Announcement deleted successfully.",
            "success"
        );


        await loadAdminAnnouncements();


    } catch (error) {

        console.error("Failed to delete announcement:", error);

        showAnnouncementMessage(
            announcementMessage,
            "Unable to delete announcement.",
            "error"
        );


    } finally {

        button.disabled = false;

    }

}


// Search functionality

adminAnnouncementSearch.addEventListener(
    "input",
    renderAdminAnnouncements
);


// Load announcements after administrator verification

document.addEventListener(
    "admin-ready",
    loadAdminAnnouncements
);
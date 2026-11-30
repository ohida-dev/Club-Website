// Owner access elements

const ownerLoading =
    document.getElementById("owner-loading");

const ownerAccessDenied =
    document.getElementById("owner-access-denied");

const ownerContent =
    document.getElementById("owner-content");


// Invitation form elements

const inviteAdminForm =
    document.getElementById("invite-admin-form");

const inviteFullName =
    document.getElementById("invite-full-name");

const inviteEmail =
    document.getElementById("invite-email");

const inviteAdminButton =
    document.getElementById("invite-admin-button");

const inviteMessage =
    document.getElementById("invite-message");


// Team member elements

const adminMembersList =
    document.getElementById("admin-members-list");

const refreshAdminsButton =
    document.getElementById("refresh-admins-button");

const teamMessage =
    document.getElementById("team-message");


// Statistics elements

const totalAdmins =
    document.getElementById("total-admins");

const totalOwners =
    document.getElementById("total-owners");

const regularAdmins =
    document.getElementById("regular-admins");


// Application state

let teamMembers = [];

let ownerAuthorized = false;

let teamLoading = false;

let invitationSending = false;

let removingAdmin = false;


// Display feedback messages

function showAdminMessage(element, message, type) {

    element.textContent = message;

    element.className = `message-${type}`;

}


// Communicate with the Edge Function

async function callManageAdmins(action, parameters = {}) {

    const { data, error } =
        await supabaseClient.functions.invoke(
            "manage-admins",
            {
                body: {
                    ...parameters,
                    action: action
                }
            }
        );

    if (error) {

        let errorMessage = error.message;

        if (error.context instanceof Response) {

            try {

                const response =
                    await error.context.json();

                errorMessage =
                    response.error || errorMessage;

            } catch {

                // Use the original error message

            }

        }

        throw new Error(errorMessage);

    }

    if (!data?.success) {

        throw new Error(
            data?.error || "Request failed."
        );

    }

    return data;

}


// Format account creation date

function formatAdminDate(date) {

    return new Date(date).toLocaleDateString("en-GB", {

        day: "numeric",

        month: "short",

        year: "numeric"

    });

}


// Generate initials for member avatars

function getAdminInitials(name) {

    return name

        .trim()

        .split(/\s+/)

        .slice(0, 2)

        .map(word => word.charAt(0).toUpperCase())

        .join("");

}


// Update administrator statistics

function updateAdminStatistics() {

    totalAdmins.textContent =
        teamMembers.length;

    totalOwners.textContent =
        teamMembers.filter(
            member => member.role === "owner"
        ).length;

    regularAdmins.textContent =
        teamMembers.filter(
            member => member.role === "admin"
        ).length;

}


// Render team members

function renderAdminMembers() {

    adminMembersList.replaceChildren();

    if (teamMembers.length === 0) {

        const message = document.createElement("p");

        message.className = "team-description";

        message.textContent = "No administrators found.";

        adminMembersList.appendChild(message);

        return;

    }


    teamMembers.forEach(member => {

        const card = document.createElement("article");

        card.className = "admin-member-card";


        card.innerHTML = `

            <div class="admin-member-info">

                <div class="admin-member-avatar"></div>

                <div class="admin-member-details">

                    <h3></h3>

                    <span class="member-role"></span>

                    <p></p>

                </div>

            </div>

        `;


        // Display initials

        card.querySelector(".admin-member-avatar")
            .textContent =
                getAdminInitials(member.full_name);


        // Display member name

        card.querySelector("h3")
            .textContent = member.full_name;


        // Display member role

        const roleBadge =
            card.querySelector(".member-role");

        roleBadge.textContent = member.role;

        roleBadge.classList.add(
            member.role === "owner"
                ? "owner"
                : "admin"
        );


        // Display account information

        const details =
            card.querySelector(".admin-member-details p");

        details.textContent =
            member.role === "owner"

                ? "Protected owner account"

                : `Added ${formatAdminDate(member.created_at)}`;


        // Only regular administrators can be removed

        if (member.role === "admin") {

            const removeButton =
                document.createElement("button");

            removeButton.type = "button";

            removeButton.className = "remove-admin-btn";

            removeButton.textContent = "Remove";

            removeButton.disabled = removingAdmin;

            removeButton.addEventListener("click", () => {

                removeAdministrator(member);

            });

            card.appendChild(removeButton);

        }


        adminMembersList.appendChild(card);

    });

}


// Load administrator list

async function loadAdminMembers() {

    if (!ownerAuthorized || teamLoading) {

        return;

    }

    teamLoading = true;

    refreshAdminsButton.disabled = true;

    refreshAdminsButton.textContent = "Loading...";


    try {

        const result = await callManageAdmins("list");

        teamMembers = result.admins || [];

        updateAdminStatistics();

        renderAdminMembers();

    } catch (error) {

        console.error("Failed to load administrators:", error);

        teamMembers = [];

        adminMembersList.replaceChildren();

        totalAdmins.textContent = "—";

        totalOwners.textContent = "—";

        regularAdmins.textContent = "—";

        showAdminMessage(
            teamMessage,
            error.message,
            "error"
        );

    } finally {

        teamLoading = false;

        refreshAdminsButton.disabled = false;

        refreshAdminsButton.textContent = "↻ Refresh";

    }

}


// Invite a new administrator

inviteAdminForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!ownerAuthorized || invitationSending) {

        return;

    }

    const fullName = inviteFullName.value.trim();

    const email = inviteEmail.value.trim().toLowerCase();


    if (fullName.length < 2 || fullName.length > 150) {

        showAdminMessage(
            inviteMessage,
            "Please enter a valid full name.",
            "error"
        );

        return;

    }


    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        showAdminMessage(
            inviteMessage,
            "Please enter a valid email address.",
            "error"
        );

        return;

    }


    const confirmed = confirm(

        `Invite ${fullName} (${email}) as a CoolKidz administrator?`

    );

    if (!confirmed) {

        return;

    }


    invitationSending = true;

    inviteAdminButton.disabled = true;

    inviteAdminButton.textContent = "Sending invitation...";

    inviteMessage.textContent = "";


    try {

        const result = await callManageAdmins("invite", {

            full_name: fullName,

            email: email

        });


        showAdminMessage(

            inviteMessage,

            result.message ||
                "Invitation sent successfully!",

            "success"

        );


        inviteAdminForm.reset();

        await loadAdminMembers();


    } catch (error) {

        console.error("Invitation failed:", error);

        showAdminMessage(
            inviteMessage,
            error.message,
            "error"
        );

    } finally {

        invitationSending = false;

        inviteAdminButton.disabled = false;

        inviteAdminButton.textContent = "✉ Send Invitation";

    }

});


// Remove administrator access

async function removeAdministrator(member) {

    if (!ownerAuthorized ||
        removingAdmin ||
        member.role !== "admin") {

        return;

    }


    const confirmed = confirm(

        `Remove administrator access for ${member.full_name}?\n\n` +

        "They will no longer be able to manage CoolKidz."

    );


    if (!confirmed) {

        return;

    }


    removingAdmin = true;

    teamMessage.textContent = "";

    renderAdminMembers();


    try {

        const result = await callManageAdmins("remove", {

            user_id: member.user_id

        });


        teamMembers = teamMembers.filter(

            admin => admin.user_id !== member.user_id

        );

        updateAdminStatistics();


        showAdminMessage(

            teamMessage,

            result.message ||
                "Administrator removed successfully.",

            "success"

        );


        await loadAdminMembers();


    } catch (error) {

        console.error("Administrator removal failed:", error);

        showAdminMessage(
            teamMessage,
            error.message,
            "error"
        );

    } finally {

        removingAdmin = false;

        renderAdminMembers();

    }

}


// Refresh administrator list

refreshAdminsButton.addEventListener("click", () => {

    teamMessage.textContent = "";

    loadAdminMembers();

});


// Verify owner access

async function initializeManageAdmins() {

    try {

        const { data, error } =
            await supabaseClient.rpc("is_owner");


        if (error) {

            throw error;

        }


        ownerLoading.hidden = true;


        if (data !== true) {

            ownerAccessDenied.hidden = false;

            return;

        }


        ownerAuthorized = true;

        ownerContent.hidden = false;

        inviteAdminButton.disabled = false;


        await loadAdminMembers();


    } catch (error) {

        console.error(
            "Owner verification failed:",
            error
        );

        ownerLoading.hidden = false;

        ownerLoading.textContent =
            "Unable to verify owner access. Please refresh.";

    }

}


// Initialize after administrator authentication

document.addEventListener(

    "admin-ready",

    initializeManageAdmins

);
// Reports page elements

const reportEventFilter =
    document.getElementById("report-event-filter");

const reportSearch =
    document.getElementById("report-search");

const refreshReportsButton =
    document.getElementById("refresh-reports-button");

const exportExcelButton =
    document.getElementById("export-excel-button");

const reportsMessage =
    document.getElementById("reports-message");

const reportsResultCount =
    document.getElementById("reports-result-count");

const reportsTableBody =
    document.getElementById("reports-table-body");

const reportsEmptyState =
    document.getElementById("reports-empty-state");

const eventAttendanceSummary =
    document.getElementById("event-attendance-summary");

const reportTotalAttendance =
    document.getElementById("report-total-attendance");

const reportUniqueStudents =
    document.getElementById("report-unique-students");

const reportTrackedEvents =
    document.getElementById("report-tracked-events");

const reportAverageAttendance =
    document.getElementById("report-average-attendance");

// Application state

let reportEvents = [];

let attendanceRecords = [];

let filteredRecords = [];

let reportsLoading = false;

// Display feedback messages

function showReportsMessage(message, type) {

    reportsMessage.textContent = message;

    reportsMessage.className = `message-${type}`;

}

// Format check-in date and time

function formatCheckInTime(date) {

    return new Date(date).toLocaleString("en-GB", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

        hour12: false

    });

}

// Find event title using its ID

function getReportEventTitle(eventId) {

    const event = reportEvents.find(
        event => event.id === eventId
    );

    return event ? event.title : "Unknown Event";

}

// Retrieve all rows using pagination

async function fetchReportRows(table, columns, orderColumn) {

    const pageSize = 500;

    let start = 0;

    let rows = [];

    while (true) {

        const { data, error } = await supabaseClient

            .from(table)

            .select(columns)

            .order(orderColumn, { ascending: false })

            .order("id", { ascending: true })

            .range(start, start + pageSize - 1);

        if (error) {

            throw error;

        }

        rows.push(...data);

        if (data.length < pageSize) {

            break;

        }

        start += pageSize;

    }

    return rows;

}

// Load events and attendance records

async function loadReports() {

    if (reportsLoading) {

        return;

    }

    reportsLoading = true;

    refreshReportsButton.disabled = true;

    exportExcelButton.disabled = true;

    refreshReportsButton.textContent = "Loading...";

    reportsResultCount.textContent =
        "Loading attendance records...";

    reportsMessage.textContent = "";

    try {

        const [events, records] = await Promise.all([

            fetchReportRows(
                "events",
                "id, title, event_date",
                "event_date"
            ),

            fetchReportRows(
                "attendance_records",
                "id, event_id, student_name, student_id, checked_in_at",
                "checked_in_at"
            )

        ]);

        reportEvents = events;

        attendanceRecords = records;

        populateEventFilter();

        applyReportFilters();

        renderEventSummary();

    } catch (error) {

        console.error("Failed to load reports:", error);

        attendanceRecords = [];

        filteredRecords = [];

        reportsTableBody.replaceChildren();

        reportsEmptyState.hidden = true;

        reportTotalAttendance.textContent = "—";

        reportUniqueStudents.textContent = "—";

        reportTrackedEvents.textContent = "—";

        reportAverageAttendance.textContent = "—";

        reportsResultCount.textContent =
            "Unable to load attendance records.";

        eventAttendanceSummary.textContent =
            "Unable to load event statistics.";

        showReportsMessage(
            "Failed to retrieve attendance reports. Please try again.",
            "error"
        );

    } finally {

        reportsLoading = false;

        refreshReportsButton.disabled = false;

        refreshReportsButton.textContent = "↻ Refresh";

    }

}

// Populate event dropdown

function populateEventFilter() {

    const previousSelection = reportEventFilter.value;

    reportEventFilter.replaceChildren();

    const allOption = document.createElement("option");

    allOption.value = "all";

    allOption.textContent = "All Events";

    reportEventFilter.appendChild(allOption);

    reportEvents.forEach(event => {

        const option = document.createElement("option");

        option.value = event.id;

        option.textContent =
            `${event.title} — ${event.event_date}`;

        reportEventFilter.appendChild(option);

    });

    const selectionExists = reportEvents.some(
        event => event.id === previousSelection
    );

    reportEventFilter.value =
        selectionExists ? previousSelection : "all";

}

// Filter attendance records

function applyReportFilters() {

    const selectedEvent = reportEventFilter.value;

    const searchTerm =
        reportSearch.value.trim().toLowerCase();

    filteredRecords = attendanceRecords.filter(record => {

        const matchesEvent =

            selectedEvent === "all" ||

            record.event_id === selectedEvent;

        const matchesSearch =

            record.student_name
                .toLowerCase()
                .includes(searchTerm) ||

            record.student_id
                .toLowerCase()
                .includes(searchTerm);

        return matchesEvent && matchesSearch;

    });

    renderAttendanceTable();

    updateReportStatistics();

    exportExcelButton.disabled =
    filteredRecords.length === 0;

}

// Render attendance table

function renderAttendanceTable() {

    reportsTableBody.replaceChildren();

    reportsResultCount.textContent =

        `Showing ${filteredRecords.length} of ` +

        `${attendanceRecords.length} attendance records`;

    reportsEmptyState.hidden =
        filteredRecords.length !== 0;

    filteredRecords.forEach((record, index) => {

        const row = document.createElement("tr");

        const values = [

            index + 1,

            record.student_name,

            record.student_id,

            getReportEventTitle(record.event_id),

            formatCheckInTime(record.checked_in_at)

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        reportsTableBody.appendChild(row);

    });

}

// Calculate attendance statistics

function updateReportStatistics() {

    const totalAttendance = filteredRecords.length;

    const uniqueStudents = new Set(

        filteredRecords.map(record => record.student_id)

    ).size;

    const trackedEvents = new Set(

        filteredRecords.map(record => record.event_id)

    ).size;

    const averageAttendance = trackedEvents > 0

        ? totalAttendance / trackedEvents

        : 0;

    reportTotalAttendance.textContent =
        totalAttendance.toLocaleString();

    reportUniqueStudents.textContent =
        uniqueStudents.toLocaleString();

    reportTrackedEvents.textContent =
        trackedEvents.toLocaleString();

    reportAverageAttendance.textContent =
        Number(averageAttendance.toFixed(1)).toLocaleString();

}

// Render attendance comparison by event

function renderEventSummary() {

    eventAttendanceSummary.replaceChildren();

    if (reportEvents.length === 0) {

        eventAttendanceSummary.textContent =
            "No events available.";

        return;

    }

    // Count attendance for each event

    const eventCounts = new Map();

    attendanceRecords.forEach(record => {

        const currentCount =
            eventCounts.get(record.event_id) || 0;

        eventCounts.set(
            record.event_id,
            currentCount + 1
        );

    });

    const summary = reportEvents.map(event => ({

        title: event.title,

        count: eventCounts.get(event.id) || 0

    }));

    // Highest attendance appears first

    summary.sort((a, b) => b.count - a.count);

    const highestAttendance = Math.max(

        ...summary.map(event => event.count),

        1

    );

    summary.forEach(event => {

        const item = document.createElement("article");

        item.className = "event-summary-item";

        item.innerHTML = `

            <div class="event-summary-heading">

                <h3></h3>

                <span class="event-summary-count"></span>

            </div>

            <div class="event-summary-track">

                <div class="event-summary-fill"></div>

            </div>

        `;

        item.querySelector("h3").textContent =
            event.title;

        item.querySelector(".event-summary-count")
            .textContent = `${event.count} students`;

        const percentage =
            (event.count / highestAttendance) * 100;

        item.querySelector(".event-summary-fill")
            .style.width = `${percentage}%`;

        eventAttendanceSummary.appendChild(item);

    });

}

// Event listeners

reportEventFilter.addEventListener(
    "change",
    applyReportFilters
);

reportSearch.addEventListener(
    "input",
    applyReportFilters
);

refreshReportsButton.addEventListener(
    "click",
    loadReports
);

// Initialize after administrator verification

document.addEventListener("admin-ready", loadReports);

// =========================
// EXCEL EXPORT
// =========================

function exportAttendanceExcel() {

    if (reportsLoading || filteredRecords.length === 0) {

        showReportsMessage(
            "No attendance records available to export.",
            "error"
        );

        return;

    }


    if (typeof XLSX === "undefined") {

        showReportsMessage(
            "Excel library failed to load. Please refresh.",
            "error"
        );

        return;

    }


    try {

        // Prepare attendance data

        const excelRecords = filteredRecords.map(
            (record, index) => ({

                "No.": index + 1,

                "Student Name": record.student_name,

                "Student ID": String(record.student_id),

                "Event": getReportEventTitle(record.event_id),

                "Check-in Time": formatCheckInTime(
                    record.checked_in_at
                )

            })
        );


        // Create attendance worksheet

        const attendanceSheet =
            XLSX.utils.json_to_sheet(excelRecords);


        // Set column widths

        attendanceSheet["!cols"] = [

            { wch: 8 },

            { wch: 30 },

            { wch: 20 },

            { wch: 35 },

            { wch: 28 }

        ];


        // Add Excel column filters

        attendanceSheet["!autofilter"] = {

            ref: attendanceSheet["!ref"]

        };


        // Calculate summary statistics

        const totalCheckIns = filteredRecords.length;


        const uniqueStudents = new Set(

            filteredRecords.map(
                record => record.student_id
            )

        ).size;


        const trackedEvents = new Set(

            filteredRecords.map(
                record => record.event_id
            )

        ).size;


        const averageAttendance = trackedEvents > 0

            ? Number(
                (totalCheckIns / trackedEvents).toFixed(1)
            )

            : 0;


        const selectedEvent =
            reportEventFilter.value === "all"

                ? "All Events"

                : getReportEventTitle(
                    reportEventFilter.value
                );


        // Create summary worksheet

        const summaryData = [

            ["CoolKidz Attendance Report"],

            [],

            ["Generated At", formatCheckInTime(new Date())],

            ["Selected Event", selectedEvent],

            ["Search Filter", reportSearch.value.trim() || "None"],

            [],

            ["Statistic", "Value"],

            ["Total Check-ins", totalCheckIns],

            ["Unique Students", uniqueStudents],

            ["Events with Attendance", trackedEvents],

            ["Average Attendance", averageAttendance]

        ];


        const summarySheet =
            XLSX.utils.aoa_to_sheet(summaryData);


        summarySheet["!cols"] = [

            { wch: 30 },

            { wch: 40 }

        ];


        // Create event breakdown worksheet

        const eventCounts = new Map();


        filteredRecords.forEach(record => {

            const count =
                eventCounts.get(record.event_id) || 0;

            eventCounts.set(
                record.event_id,
                count + 1
            );

        });


        const eventBreakdown = Array.from(
            eventCounts.entries()
        ).map(([eventId, count]) => ({

            "Event": getReportEventTitle(eventId),

            "Total Attendance": count

        }));


        eventBreakdown.sort(

            (a, b) =>
                b["Total Attendance"] -
                a["Total Attendance"]

        );


        const breakdownSheet =
            XLSX.utils.json_to_sheet(eventBreakdown);


        breakdownSheet["!cols"] = [

            { wch: 40 },

            { wch: 22 }

        ];


        // Create Excel workbook

        const workbook = XLSX.utils.book_new();


        XLSX.utils.book_append_sheet(

            workbook,

            attendanceSheet,

            "Attendance Records"

        );


        XLSX.utils.book_append_sheet(

            workbook,

            summarySheet,

            "Summary"

        );


        XLSX.utils.book_append_sheet(

            workbook,

            breakdownSheet,

            "Event Breakdown"

        );


        // Generate filename

        const safeEventName = selectedEvent

            .replace(/[^a-zA-Z0-9_-]/g, "-")

            .replace(/-+/g, "-")

            .slice(0, 80);


        const date = getAdminToday();


        const filename =
            `CoolKidz-Attendance-${safeEventName}-${date}.xlsx`;


        // Download Excel file

        XLSX.writeFile(workbook, filename);


        showReportsMessage(

            "Excel report exported successfully!",

            "success"

        );


    } catch (error) {

        console.error("Excel export failed:", error);

        showReportsMessage(

            "Unable to export attendance. Please try again.",

            "error"

        );

    }

}


// Export button listener

exportExcelButton.addEventListener(

    "click",

    exportAttendanceExcel

);
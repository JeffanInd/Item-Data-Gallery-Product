const firebaseConfig = {
  apiKey: "AIzaSyBTtzq1S6svwLAq4T94XkqjUYKcQYt9LAw",
  authDomain: "item-data-gallery.firebaseapp.com",
  projectId: "item-data-gallery",
  storageBucket: "item-data-gallery.firebasestorage.app",
  messagingSenderId: "666612757567",
  appId: "1:666612757567:web:7ed94565e9bc66a7f5b48a",
  measurementId: "G-2M4JB9G20N"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const ITEMS_COLLECTION = "items";

// ================= ELEMENTS =================

const kodeSelector = document.getElementById("kodeSelector");
const kategoriSelector = document.getElementById("kategoriSelector");
const vendorSelector = document.getElementById("vendorSelector");
const itemDetail = document.getElementById("itemDetail");
const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const KodeSearch = document.getElementById("KodeSearch");
const excelFile = document.getElementById("excelFile");
const uploadExcelButton = document.getElementById("uploadExcelButton");
const deleteItemButton = document.getElementById("deleteItemButton");
const dataStatus = document.getElementById("dataStatus");


// ================= DATA =================
let data = {};
let filteredItems = [];
let currentIndex = 0;
let currentMode = "menu";

// ================= CLOCK =================
document.addEventListener("DOMContentLoaded", () => {
    updateClock();
    setInterval(updateClock, 1000);

});

function updateClock() {
    const now = new Date();
    const days = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday"
    ];

    const months = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
    ];

    const timeEl = document.getElementById("clock-time");
    const dateEl = document.getElementById("clock-date");
    if (!timeEl || !dateEl) return;
    timeEl.textContent =
        now.toLocaleTimeString("en-US", {
            hour12: false
        });

    dateEl.textContent =
        `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}


// ================= HELPERS =================
function normalizeText(value) {

    if (
        value === undefined ||
        value === null
    ) {
        return "";
    }

    return String(value).trim();
}


function escapeHtml(value) {
    return normalizeText(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function normalizeHeader(value) {
    return normalizeText(value)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function readExcelValue(row, aliases) {
    const keys = Object.keys(row);
    for (const alias of aliases) {
        const wanted =
            normalizeHeader(alias);

        const found =
            keys.find(
                key =>
                    normalizeHeader(key) === wanted
            );

        if (found !== undefined) {
            return row[found];

        }

    }

    return "";
}


// ================= EXCEL ITEM =================
function excelRowToItem(row) {
    return {

        vendor:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "vendor",
                        "supplier"
                    ]
                )
            ),

        nama:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "nama",
                        "name",
                        "item name",
                        "itemname"
                    ]
                )
            ),

        kategori:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "kategori",
                        "category"
                    ]
                )
            ),

        subkategori:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "subkategori",
                        "subcategory",
                        "sub category"
                    ]
                )
            ),

        warna:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "warna",
                        "color"
                    ]
                )
            ),

        tier:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "tier",
                        "status"
                    ]
                )
            ),

        cbm:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "cbm"
                    ]
                )
            ),

        hts:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "hts",
                        "hts code",
                        "htscode"
                    ]
                )
            ),

        gambar:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "gambar",
                        "image",
                        "image url",
                        "imageurl",
                        "url gambar"
                    ]
                )
            ),

        keterangan:
            normalizeText(
                readExcelValue(
                    row,
                    [
                        "keterangan",
                        "description",
                        "descriptions"
                    ]
                )
            )

    };

}


function getExcelCode(row) {

    return normalizeText(
        readExcelValue(
            row,
            [
                "kode",
                "code",
                "item code",
                "itemcode",
                "item_code",
                "sku",
                "item"
            ]
        )
    ).toUpperCase();

}


// ================= STATUS =================
function setStatus(message, type = "info") {
    if (!dataStatus) return;
    dataStatus.textContent = message;
    dataStatus.className =
        `data-status ${type}`;

}

// ================= SORT =================
function sortedKeys() {

    return Object.keys(data).sort(
        (a, b) =>
            a.localeCompare(
                b,
                undefined,
                {
                    numeric: true,
                    sensitivity: "base"
                }
            )
    );

}


// ================= RENDER OPTIONS =================

function renderOptions(
    select,
    placeholder,
    values
) {

    select.innerHTML =
        `<option value="">${placeholder}</option>`;

    values
        .filter(Boolean)
        .forEach(value => {

            const opt =
                document.createElement("option");

            opt.value = value;
            opt.textContent = value;
            select.appendChild(opt);

        });

}

// ========================================================
// FIRESTORE LOAD
// ========================================================

async function loadItemsFromFirestore() {
    try {

        setStatus(
            "Loading item data...",
            "info"
        );

        const snapshot =
            await db
                .collection(ITEMS_COLLECTION)
                .get();

        data = {};
        snapshot.forEach(doc => {
            const item =
                doc.data() || {};

            const code =
                normalizeText(
                    item.kode || doc.id
                ).toUpperCase();

            if (code) {

                data[code] = {
                ...item,
                kode: code,
                _docId: doc.id
            };

            }

        });

        initDropdowns();
        resetGallery();
        setStatus(
            `${Object.keys(data).length.toLocaleString()} item loaded from Firestore.`,
            "success"
        );

    } catch (error) {

        console.error(error);

        setStatus(
            `Failed to load Firestore: ${error.message}`,
            "error"
        );

        alert(
            "Firestore tidak dapat dibaca. " +
            "Periksa firebaseConfig dan Firestore Rules."
        );

    }

}


// ========================================================
// DROPDOWNS
// ========================================================
function initDropdowns() {
    const keys =
        sortedKeys();
    const categories =
        [
            ...new Set(
                keys
                    .map(
                        key =>
                            data[key].kategori
                    )
                    .filter(Boolean)
            )
        ].sort(
            (a, b) =>
                a.localeCompare(b)
        );


    const vendors =
        [
            ...new Set(
                keys
                    .map(
                        key =>
                            data[key].vendor
                    )
                    .filter(Boolean)
            )
        ].sort(
            (a, b) =>
                a.localeCompare(
                    b,
                    undefined,
                    {
                        numeric: true,
                        sensitivity: "base"
                    }
                )
        );


    renderOptions(
        kodeSelector,
        "-- Select Code --",
        keys
    );


    renderOptions(
        kategoriSelector,
        "-- Select Category --",
        categories
    );


    renderOptions(
        vendorSelector,
        "-- Select Vendor --",
        vendors
    );

}


// ========================================================
// DISPLAY SINGLE ITEM
// ========================================================
function showItem(index) {

    if (
        index < 0 ||
        index >= filteredItems.length
    ) {
        return;
    }

    currentIndex = index;
    const key =
        filteredItems[currentIndex];

    const item =
        data[key];

    if (!item) return;
    itemDetail.style.display =
        "block";

    itemDetail.innerHTML = `

<div class="item-card">
    <div class="item-info">
        <div class="item-row">
            <span class="item-label">
                Vendor :
            </span>
            ${escapeHtml(item.vendor || "-")}
        </div>

        <div class="item-row">
            <span class="item-label">
                Item Code :
            </span>
            ${escapeHtml(key)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Item Name :
            </span>
            ${escapeHtml(item.nama)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Category :
            </span>
            ${escapeHtml(item.kategori)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Sub Category :
            </span>
            ${escapeHtml(item.subkategori)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Color :
            </span>
            ${escapeHtml(item.warna)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Tier :
            </span>
            ${escapeHtml(item.tier)}
        </div>

        <div class="item-row">
            <span class="item-label">
                CBM :
            </span>
            ${escapeHtml(item.cbm)}
        </div>


        <div class="item-row">
            <span class="item-label">
                HTS Code :
            </span>
            ${escapeHtml(item.hts)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Descriptions :
            </span>
            <br>
            ${escapeHtml(item.keterangan)}
        </div>

            <div class="item-delete-area">
            <button
                type="button"
                class="edit-item-button"
                onclick="editSelectedItem()"
            >
                ✏️ Edit This Item
            </button>
            <button
                type="button"
                class="delete-item-button"
                onclick="deleteSelectedItem()"
            >
                🗑️ Delete This Item
            </button>
        </div>

    </div>

    <div class="item-image-box">

        ${
            item.gambar

            ?

            `
            <img
                src="${escapeHtml(item.gambar)}"
                onclick="toggleZoom(this)"
                alt="${escapeHtml(key)}"
            >
            `

            :

            `
            <div class="no-image">
                No Image
            </div>
            `
        }

    </div>

</div>

`;

    previousButton.disabled =
        currentIndex === 0;
    nextButton.disabled =
        currentIndex ===
        filteredItems.length - 1;

    if (deleteItemButton) {

        deleteItemButton.disabled =
            false;
    }
}

// ========================================================
// EDIT ITEM
// ========================================================

function editSelectedItem() {

    const code = filteredItems[currentIndex];

    if (!code || !data[code]) {
        alert("Silakan pilih item terlebih dahulu.");
        return;
    }

    const item = data[code];

    itemDetail.innerHTML = `

    <div class="item-card">

        <h3>Edit Item Data</h3>

        <form id="editItemForm">

            <div class="edit-form-grid">

                <div class="edit-field">
                    <label>Vendor</label>
                    <input
                        type="text"
                        id="editVendor"
                        value="${escapeHtml(item.vendor)}"
                    >
                </div>

                <div class="edit-field">
                    <label>Item Code</label>
                    <input
                        type="text"
                        id="editKode"
                        value="${escapeHtml(item.kode || code)}"
                        required
                    >
                </div>

                <div class="edit-field full-width">
                    <label>Item Name</label>
                    <textarea
                        id="editNama"
                        required
                    >${escapeHtml(item.nama)}</textarea>
                </div>

                <div class="edit-field">
                    <label>Category</label>
                    <input
                        type="text"
                        id="editKategori"
                        value="${escapeHtml(item.kategori)}"
                    >
                </div>

                <div class="edit-field">
                    <label>Sub Category</label>
                    <input
                        type="text"
                        id="editSubkategori"
                        value="${escapeHtml(item.subkategori)}"
                    >
                </div>

                <div class="edit-field">
                    <label>Color</label>
                    <input
                        type="text"
                        id="editWarna"
                        value="${escapeHtml(item.warna)}"
                    >
                </div>

                <div class="edit-field">
                    <label>Tier</label>
                    <input
                        type="text"
                        id="editTier"
                        value="${escapeHtml(item.tier)}"
                    >
                </div>

                <div class="edit-field">
                    <label>CBM</label>
                    <input
                        type="text"
                        id="editCbm"
                        value="${escapeHtml(item.cbm)}"
                    >
                </div>

                <div class="edit-field">
                    <label>HTS Code</label>
                    <input
                        type="text"
                        id="editHts"
                        value="${escapeHtml(item.hts)}"
                    >
                </div>

                <div class="edit-field full-width">
                    <label>Image URL</label>
                    <input
                        type="url"
                        id="editGambar"
                        value="${escapeHtml(item.gambar)}"
                    >
                </div>

                <div class="edit-field full-width">
                    <label>Descriptions</label>
                    <textarea
                        id="editKeterangan"
                    >${escapeHtml(item.keterangan)}</textarea>
                </div>

            </div>

            <div class="edit-action-area">

                <button
                    type="submit"
                    class="save-item-button"
                    id="saveEditButton"
                >
                    💾 SAVE CHANGES
                </button>

                <button
                    type="button"
                    class="cancel-edit-button"
                    onclick="cancelEditItem()"
                >
                    CANCEL
                </button>

            </div>

        </form>

    </div>

    `;

    previousButton.disabled = true;
    nextButton.disabled = true;

    if (deleteItemButton) {
        deleteItemButton.disabled = true;
    }

    document.getElementById("editItemForm")
        .addEventListener("submit", saveEditedItem);

}


// ========================================================
// SAVE EDITED ITEM TO FIRESTORE
// ========================================================

async function saveEditedItem(event) {

    event.preventDefault();

    const oldCode = filteredItems[currentIndex];

    if (!oldCode || !data[oldCode]) {
        alert("Data item tidak ditemukan.");
        return;
    }

    const oldItem = data[oldCode];

    const newCode = normalizeText(
        document.getElementById("editKode").value
    ).toUpperCase();

    if (!newCode) {
        alert("Item Code tidak boleh kosong.");
        return;
    }

    // Ambil semua nilai terbaru
    const updatedItem = {

        vendor: normalizeText(
            document.getElementById("editVendor").value
        ),

        kode: newCode,

        nama: normalizeText(
            document.getElementById("editNama").value
        ),

        kategori: normalizeText(
            document.getElementById("editKategori").value
        ),

        subkategori: normalizeText(
            document.getElementById("editSubkategori").value
        ),

        warna: normalizeText(
            document.getElementById("editWarna").value
        ),

        tier: normalizeText(
            document.getElementById("editTier").value
        ),

        cbm: normalizeText(
            document.getElementById("editCbm").value
        ),

        hts: normalizeText(
            document.getElementById("editHts").value
        ),

        gambar: normalizeText(
            document.getElementById("editGambar").value
        ),

        keterangan: normalizeText(
            document.getElementById("editKeterangan").value
        )

    };

    if (!updatedItem.nama) {
        alert("Item Name tidak boleh kosong.");
        return;
    }

    const oldDocId = oldItem._docId || oldCode;

    const newDocRef = db
        .collection(ITEMS_COLLECTION)
        .doc(newCode);

    const saveButton = document.getElementById(
        "saveEditButton"
    );

    try {

        saveButton.disabled = true;
        saveButton.textContent = "SAVING...";

        setStatus(
            `Updating item ${oldCode}...`,
            "info"
        );

        // Periksa apakah kode baru sudah digunakan
        if (newCode !== oldDocId) {

            const duplicate = await newDocRef.get();

            if (duplicate.exists) {
                throw new Error(
                    `Item Code ${newCode} sudah digunakan oleh item lain.`
                );
            }

        }

        // Batch memastikan pemindahan dokumen dan
        // penghapusan dokumen lama dilakukan bersama.
        const batch = db.batch();

        batch.set(
            newDocRef,
            updatedItem
        );

        // Jika kode berubah, hapus dokumen lama
        if (newCode !== oldDocId) {

            const oldDocRef = db
                .collection(ITEMS_COLLECTION)
                .doc(oldDocId);

            batch.delete(oldDocRef);

        }

        await batch.commit();

        // Update data lokal
        delete data[oldCode];

        data[newCode] = {
            ...updatedItem,
            _docId: newCode
        };

        // Perbarui dropdown
        initDropdowns();

        // Tampilkan item yang sudah diedit
        filteredItems = [newCode];
        currentIndex = 0;
        currentMode = "single";

        kodeSelector.value = newCode;
        kategoriSelector.value = "";
        vendorSelector.value = "";
        KodeSearch.value = "";

        showItem(0);

        setStatus(
            `Item ${newCode} successfully updated.`,
            "success"
        );

        alert(
            "Data item berhasil diperbarui di Firestore."
        );

    }

    catch (error) {

        console.error("EDIT ITEM ERROR:", error);

        setStatus(
            `Update failed: ${error.message}`,
            "error"
        );

        alert(
            `Gagal memperbarui item:\n${error.message}`
        );

        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = "💾 SAVE CHANGES";
        }
    }
}

// ========================================================
// CANCEL EDIT
// ========================================================
function cancelEditItem() {
    showItem(currentIndex);

}

// REGISTER GLOBAL FUNCTIONS

window.editSelectedItem = editSelectedItem;
window.saveEditedItem = saveEditedItem;
window.cancelEditItem = cancelEditItem;

// ========================================================
// DISPLAY MULTIPLE
// ========================================================
function renderItemList(keys) {
    itemDetail.innerHTML = "";
    itemDetail.style.display =
        "block";


    if (!keys.length) {

        itemDetail.innerHTML =
            `
            <div class="item-card">
                <strong>
                    No item found.
                </strong>
            </div>
            `;

        return;

    }

    keys.forEach(key => {
        const item =
            data[key];

        const div =
            document.createElement("div");
        div.innerHTML = `

<div
    class="item-card"
    style="margin-bottom:20px;"
>

    <div class="item-info">

        <div class="item-row">
            <span class="item-label">
                Vendor :
            </span>
            ${escapeHtml(item.vendor || "-")}
        </div>


        <div class="item-row">
            <span class="item-label">
                Item Code :
            </span>
            ${escapeHtml(key)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Item Name :
            </span>
            ${escapeHtml(item.nama)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Category :
            </span>
            ${escapeHtml(item.kategori)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Sub Category :
            </span>
            ${escapeHtml(item.subkategori)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Color :
            </span>
            ${escapeHtml(item.warna)}
        </div>


        <div class="item-row">
            <span class="item-label">
                Tier :
            </span>
            ${escapeHtml(item.tier)}
        </div>


        <div class="item-row">
            <span class="item-label">
                CBM :
            </span>
            ${escapeHtml(item.cbm)}
        </div>


        <div class="item-row">
            <span class="item-label">
                HTS Code :
            </span>
            ${escapeHtml(item.hts)}
        </div>

        <div class="item-row">
            <span class="item-label">
                Descriptions :
            </span>
            <br>
            ${escapeHtml(item.keterangan)}
        </div>
    </div>

    <div class="item-image-box">

        ${
            item.gambar

            ?

            `
            <img
                src="${escapeHtml(item.gambar)}"
                onclick="toggleZoom(this)"
                alt="${escapeHtml(key)}"
            >
            `

            :

            `
            <div class="no-image">
                No Image
            </div>
            `
        }
    </div>
</div>

`;

        itemDetail.appendChild(div);

    });

    previousButton.disabled =
        true;

    nextButton.disabled =
        true;


    if (deleteItemButton) {

        deleteItemButton.disabled =
            true;

    }
}

// ========================================================
// NAVIGATION
// ========================================================
previousButton.onclick =
    () => {

        showItem(
            currentIndex - 1
        );
    };

nextButton.onclick =
    () => {

        showItem(
            currentIndex + 1
        );
    };

// ========================================================
// SELECT ITEM CODE
// ========================================================
kodeSelector.onchange = function () {

    if (!this.value) {
        resetGallery();
        return;
    }

    currentMode = "single";

    filteredItems = Object.keys(data);

    currentIndex = filteredItems.indexOf(this.value);

    kategoriSelector.value = "";
    vendorSelector.value = "";
    KodeSearch.value = "";

    showItem(currentIndex);
};


 // ========================================================
 // SMART SEARCH ITEM CODE + ITEM NAME
 // MULTI SEARCH SUPPORT
 // ========================================================

KodeSearch.oninput = function () {

    const rawTerm = this.value.trim();

    if (!rawTerm) {
        resetGallery();
        return;
    }

    // Normalisasi pencarian
    function normalizeSearch(value) {
        return String(value || "")
            .toLowerCase()
            .trim()
            .replace(/\s+/g, " ");
    }

    // Mendukung beberapa keyword:
    // ABC001, ABC002
    // Bowl, Chair
    // ABC001; Bowl
    const searchTerms = rawTerm
        .split(/[,;\n]+/)
        .map(term => normalizeSearch(term))
        .filter(Boolean);

    // Cari seluruh data berdasarkan kode dan nama
    filteredItems = sortedKeys().filter(key => {

        const item = data[key];

        if (!item) return false;

        const itemCode = normalizeSearch(
            item.kode || key
        );

        const itemName = normalizeSearch(
            item.nama
        );

        return searchTerms.some(term => {

            return (
                itemCode.includes(term) ||
                itemName.includes(term)
            );

        });

    });

    // Reset dropdown
    kategoriSelector.value = "";
    kodeSelector.value = "";
    vendorSelector.value = "";

    currentMode = "search";
    currentIndex = 0;

    // Tidak ditemukan
    if (filteredItems.length === 0) {

        itemDetail.style.display = "block";

        itemDetail.innerHTML = `
            <div class="item-card">

                <strong>ITEM NOT FOUND</strong>

                <div class="item-row">
                    Search Keyword:
                    ${escapeHtml(rawTerm)}
                </div>

                <div class="item-row">
                    Search by Item Code or Item Name.
                </div>

            </div>
        `;

        previousButton.disabled = true;
        nextButton.disabled = true;

        if (deleteItemButton) {
            deleteItemButton.disabled = true;
        }

        return;
    }

    // Satu hasil: tampilkan detail
    if (filteredItems.length === 1) {

        showItem(0);

    }

    // Banyak hasil: tampilkan seluruh item
    else {

        renderItemList(filteredItems);

    }

    // Informasi hasil pencarian
    setStatus(
        `${filteredItems.length.toLocaleString()} matching items found.`,
        "success"
    );

};

// ========================================================
// SELECT CATEGORY
// ========================================================
kategoriSelector.onchange =
    function () {
        if (!this.value) {
            resetGallery();
            return;
        }
        currentMode =
            "category";
        const keys =
            sortedKeys()
                .filter(
                    k =>
                        data[k].kategori ===
                        this.value
                );

        renderItemList(keys);
        kodeSelector.value =
            "";
        vendorSelector.value =
            "";
        KodeSearch.value =
            "";
    };

// ========================================================
// SELECT VENDOR
// ========================================================
vendorSelector.onchange =
    function () {
        if (!this.value) {
            resetGallery();
            return;
        }

        currentMode =
            "vendor";

        const keys =
            sortedKeys()
                .filter(
                    k =>
                        data[k].vendor ===
                        this.value
                );

        renderItemList(keys);
        kategoriSelector.value =
            "";
        kodeSelector.value =
            "";
        KodeSearch.value =
            "";
    };

// =======================================================
// DELETE SELECTED ITEM
// ========================================================
async function deleteSelectedItem() {
    const code =
        kodeSelector.value ||
        (
            filteredItems.length === 1
                ?
                filteredItems[currentIndex]
                :
                ""
        );


    if (
        !code ||
        !data[code]
    ) {

        alert(
            "Pilih item berdasarkan Select Code terlebih dahulu."
        );

        return;

    }

    const item =
        data[code];

    const confirmed =
        confirm(
            `Hapus item berikut dari Firestore?

${code}
${item.nama || ""}

Data ini akan dihapus permanen.`
        );
    if (!confirmed) return;
    try {

        if (deleteItemButton) {

            deleteItemButton.disabled =
                true;
        }

        setStatus(
            `Deleting ${code}...`,
            "info"
        );

        const docId = data[code]._docId || code;

        await db
        .collection(ITEMS_COLLECTION)
        .doc(docId)
        .delete();

        delete data[code];
        initDropdowns();
        resetGallery();
        setStatus(
            `Item ${code} berhasil dihapus.`,
            "success"
        );

    }

    catch (error) {
        console.error(error);
        if (deleteItemButton) {
            deleteItemButton.disabled =
                false;
        }
        setStatus(
            `Gagal menghapus ${code}: ${error.message}`,
            "error"
        );
        alert(
            `Gagal menghapus item:
${error.message}`
        );
    }
}


window.deleteSelectedItem =
    deleteSelectedItem;
// ========================================================
// EXCEL IMPORT - LARGE DATA / UNLIMITED BATCH
// ========================================================

async function uploadExcelToFirestore() {

    const file = excelFile?.files?.[0];
    if (!file) {
        alert(
            "Pilih file Excel terlebih dahulu."
        );
        return;
    }
    try {

        uploadExcelButton.disabled = true;
        setStatus(
            "Membaca file Excel...",
            "info"
        );

        // ================================================
        // READ EXCEL
        // ================================================
        const buffer =
            await file.arrayBuffer();
        const workbook =
            XLSX.read(
                buffer,
                {
                    type: "array"
                }
            );
        if (
            !workbook.SheetNames ||
            workbook.SheetNames.length === 0
        ) {
            throw new Error(
                "Sheet Excel tidak ditemukan."
            );
        }
        const sheetName =
            workbook.SheetNames[0];
        const worksheet =
            workbook.Sheets[sheetName];
        const rows =
            XLSX.utils.sheet_to_json(
                worksheet,
                {
                    defval: "",
                    raw: false
                }
            );
        if (!rows.length) {

            throw new Error(
                "Excel tidak memiliki data."
            );
        }
        console.log(
            "Total Excel rows:",
            rows.length
        );
        // ================================================
        // CONVERT EXCEL DATA
        // ================================================
        const items = [];
        const invalidRows = [];
        const duplicateRows = [];
        const seenCodes =
            new Set();
        rows.forEach(
            (row, index) => {
                const excelRowNumber =
                    index + 2;
                const code =
                    getExcelCode(row);
                // ----------------------------------------
                // NO CODE
                // ----------------------------------------
                if (!code) {
                    invalidRows.push(
                        excelRowNumber
                    );
                    return;
                }
                // ----------------------------------------
                // DUPLICATE CODE
                // ----------------------------------------
                if (
                    seenCodes.has(code)
                ) {

                    duplicateRows.push({
                        row:
                            excelRowNumber,
                        code:
                            code
                    });
                    return;
                }
                seenCodes.add(code);
                // ----------------------------------------
                // ITEM
                // ----------------------------------------
                const item =
                    excelRowToItem(row);
                item.kode =
                    code;
                items.push({
                    code:
                        code,
                    item:
                        item
                });
            }
        );
        console.log(
            "Valid items:",
            items.length
        );

        console.log(
            "Invalid rows:",
            invalidRows.length
        );

        console.log(
            "Duplicate rows:",
            duplicateRows.length
        );


        if (!items.length) {

            throw new Error(
                "Tidak ada item valid. Pastikan kolom 'kode' tersedia di Excel."
            );

        }

        // ================================================
        // FIRESTORE BATCH
        // ================================================
        /*
            Firestore maximum:
            500 writes / batch.
            Kita menggunakan 450 agar lebih aman.
        */
        const BATCH_SIZE = 450;
        const totalItems =
            items.length;
        const totalBatches =
            Math.ceil(
                totalItems / BATCH_SIZE
            );
        let uploadedCount = 0;
        setStatus(
            `Memulai upload ${totalItems.toLocaleString()} item...`,
            "info"
        );
        // ================================================
        // UPLOAD EVERY BATCH
        // ================================================

        for (
            let batchNumber = 1;
            batchNumber <= totalBatches;
            batchNumber++
        ) {

            const startIndex =
                (
                    batchNumber - 1
                ) * BATCH_SIZE;
            const endIndex =
                Math.min(
                    startIndex + BATCH_SIZE,
                    totalItems
                );
            const batchItems =
                items.slice(
                    startIndex,
                    endIndex
                );
            console.log(
                `Uploading batch ${batchNumber}/${totalBatches}`,
                batchItems.length,
                "items"
            );
            setStatus(
                `Uploading batch ${batchNumber}/${totalBatches} — ${uploadedCount.toLocaleString()} / ${totalItems.toLocaleString()} item...`,
                "info"
            );

            // ============================================
            // CREATE BATCH
            // ============================================
            const batch =
                db.batch();

            batchItems.forEach(
                ({ code, item }) => {

                    const docRef =
                        db
                            .collection(
                                ITEMS_COLLECTION
                            )
                            .doc(code);


                    batch.set(
                        docRef,
                        item,
                        {
                            merge: true
                        }
                    );

                }
            );

            // ============================================
            // COMMIT
            // ============================================
            try {
                await batch.commit();
                uploadedCount +=
                    batchItems.length;
                console.log(
                    `Batch ${batchNumber} completed.`,
                    `${uploadedCount}/${totalItems}`
                );
                setStatus(
                    `Upload berjalan: ${uploadedCount.toLocaleString()} / ${totalItems.toLocaleString()} item`,
                    "info"
                );
            }
            catch (batchError) {
                console.error(
                    `Batch ${batchNumber} ERROR:`,
                    batchError
                );
                throw new Error(
                    `Upload berhenti pada batch ${batchNumber}/${totalBatches} ` +
                    `(${startIndex + 1}-${endIndex}).

` +
                    `Item berhasil sebelumnya: ${uploadedCount}

` +
                    `Firebase Code: ${
                        batchError.code || "-"
                    }

` +
                    `Firebase Message: ${
                        batchError.message || "-"
                    }`
                );
            }
        }
        // ================================================
        // RELOAD FIRESTORE DATA
        // ================================================
        setStatus(
            "Upload selesai. Memuat ulang data...",
            "info"
        );
        await loadItemsFromFirestore();
        // ================================================
        // RESULT
        // ================================================
        let resultMessage =
            `${uploadedCount.toLocaleString()} item berhasil di-upload.`;
        if (
            invalidRows.length > 0
        ) {
            resultMessage +=
                `\n\n${
                    invalidRows.length
                } baris tidak memiliki kode item.`;
        }
        if (
            duplicateRows.length > 0
        ) {
            resultMessage +=
                `\n${
                    duplicateRows.length
                } baris duplicate dilewati.`;
        }
        console.log(
            "================================"
        );
        console.log(
            "UPLOAD FINISHED"
        );

        console.log(
            "Total uploaded:",
            uploadedCount
        );

        console.log(
            "Invalid rows:",
            invalidRows.length
        );

        console.log(
            "Duplicate rows:",
            duplicateRows.length
        );

        console.log(
            "================================"
        );


        setStatus(
            `${uploadedCount.toLocaleString()} item berhasil di-upload ke Firestore.`,
            "success"
        );


        alert(
            resultMessage
        );
        // Reset file picker
        excelFile.value = "";
    }

    catch (error) {
        console.error(
            "================================"
        );
        console.error(
            "EXCEL UPLOAD ERROR"
        );
        console.error(
            error
        );

        console.error(
            "================================"
        );
        setStatus(
            `Upload gagal: ${
                error.message
            }`,
            "error"
        );
        alert(
            `UPLOAD EXCEL GAGAL
${error.message}`
        );

    }
    finally {

        uploadExcelButton.disabled =
            false;
    }
}

// ========================================================
// BUTTON
// ========================================================
if (uploadExcelButton) {
    uploadExcelButton.addEventListener(
        "click",
        uploadExcelToFirestore
    );
}

// ========================================================
// RESET
// ========================================================
function resetGallery() {
    currentMode =
        "menu";

    filteredItems =
        [];

    currentIndex =
        0;

    itemDetail.style.display =
        "none";

    itemDetail.innerHTML =
        "";

    previousButton.disabled =
        true;

    nextButton.disabled =
        true;

    if (deleteItemButton) {

        deleteItemButton.disabled =
            true;

    }

    kodeSelector.value =
        "";

    kategoriSelector.value =
        "";

    vendorSelector.value =
        "";


    KodeSearch.value =
        "";

}

// ========================================================
// NAVIGATION LINKS
// ========================================================
function backToPurchaseOrder() {
    window.location.href =
        "https://jeffanind.github.io/Purchase-Order/";

}

function backToApp1() {
    window.location.href =
        "https://jeffanind.github.io/Appl-System-Dashboard/";

}

window.backToPurchaseOrder =
    backToPurchaseOrder;

window.backToApp1 =
    backToApp1;

// ========================================================
// IMAGE ZOOM
// ========================================================
const modal =
    document.getElementById(
        "imageModal"
    );


const zoomImg =
    document.getElementById(
        "zoomImg"
    );

const closeZoom =
    document.getElementById(
        "closeZoom"
    );

function toggleZoom(img) {

    modal.style.display =
        "flex";

    zoomImg.src =
        img.src;

}

window.toggleZoom =
    toggleZoom;

closeZoom.onclick =
    function () {

        modal.style.display =
            "none";

    };

modal.onclick =
    function () {

        modal.style.display =
            "none";

    };

zoomImg.onclick =
    function () {

        modal.style.display =
            "none";

    };

document.addEventListener(
    "keydown",
    function (e) {

        if (e.key === "Escape") {

            modal.style.display =
                "none";

        }

    }
);

// ========================================================
// START APPLICATION
// ========================================================

(async function startApp() {

    try {
        setStatus(
            "Connecting to Firebase...",
            "info"
        );
        await loadItemsFromFirestore();

    }

    catch (error) {
        console.error(error);
        setStatus(
            `Firebase authentication failed: ${error.message}`,
            "error"
        );

        alert(
            "Firebase belum siap. " +
            "Pastikan Anonymous Authentication aktif " +
            "dan firebaseConfig sudah benar."
        );

    }

})();

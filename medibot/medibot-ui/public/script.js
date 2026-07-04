// =========================
// API URL
// =========================

const API_URL =
"https://oracleapex.com/ords/campus_placement_management_system/placement/skill";


// =========================
// Get Elements
// =========================

const skillId =
document.getElementById("skillId");

const skillName =
document.getElementById("skillName");

const skillType =
document.getElementById("skillType");

const skillExistsMsg =
document.getElementById("skillExistsMsg");

const saveBtn =
document.querySelector(".save-btn");

const nextBtn =
document.querySelector(".next-btn");


// =========================
// Skill ID Validation
// =========================

skillId.addEventListener("input", function () {

    const skillIdError =
    document.getElementById("skillIdError");

    this.value =
    this.value.replace(/\D/g, "");

    if (this.value.length === 0) {

        this.setCustomValidity(
            "Skill ID is required"
        );
    }
    else if (!/^\d+$/.test(this.value)) {

        this.setCustomValidity(
            "Skill ID must contain numbers only"
        );
    }
    else if (this.value.length > 10) {

        this.value =
        this.value.slice(0, 10);

        skillIdError.textContent =
        "Skill ID cannot exceed 10 digits";

        this.setCustomValidity(
            "Skill ID cannot exceed 10 digits"
        );
    }
    else {

        skillIdError.textContent = "";
        this.setCustomValidity("");
    }

    this.reportValidity();
});


// =========================
// Check Existing Skill
// =========================

skillId.addEventListener("blur", async function () {

    const id =
    this.value.trim();

    if (!id) return;

    try {

        const response =
        await fetch(`https://oracleapex.com/ords/campus_placement_management_system/placement/skill?id=${id}`);

        if (!response.ok) {

            skillExistsMsg.textContent = "";
            saveBtn.textContent = "Save";
            return;
        }

        const data =
        await response.json();

        const skill =
        data.items
            ? data.items[0]
            : data;

        if (!skill) {

            skillExistsMsg.textContent = "";
            saveBtn.textContent = "Save";
            return;
        }

        skillExistsMsg.textContent =
        "Skill ID already exists.";

        skillName.value =
        skill.skill_name || "";

        skillType.value =
        skill.skill_type || "";

        saveBtn.textContent =
        "Update";
    }
    catch (error) {

        console.error(error);

        skillExistsMsg.textContent = "";
        saveBtn.textContent = "Save";
    }
});


// =========================
// Next Button
// =========================

nextBtn.addEventListener("click", function (e) {

    e.preventDefault();

    const confirmSave =
    confirm(
        "Do you want to save this data?"
    );

    if (confirmSave) {

        document
        .getElementById("roleForm")
        .dispatchEvent(
            new Event(
                "submit",
                {
                    cancelable: true,
                    bubbles: true
                }
            )
        );

    } else {

        document
        .getElementById("roleForm")
        .reset();

        skillExistsMsg.textContent = "";

        saveBtn.textContent =
        "Save";
    }
});


// =========================
// Submit Data
// =========================

document
.getElementById("roleForm")
.addEventListener(
"submit",
async function (e) {

    e.preventDefault();

    if (
        skillId.value.trim() === "" ||
        skillName.value.trim() === "" ||
        skillType.value.trim() === ""
    ) {

        alert(
            "Please fill all mandatory fields."
        );

        return;
    }

    const skillData = {

        skill_id:
        skillId.value.trim(),

        skill_name:
        skillName.value.trim(),

        skill_type:
        skillType.value.trim()
    };

    console.log(
        "Sending Data:",
        skillData
    );

    try {

        const response =
        await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type":
                "application/json"
            },

            body:
            JSON.stringify(skillData)
        });

        let result = null;

        const responseText =
        await response.text();

        if (responseText) {

            try {

                result =
                JSON.parse(responseText);

            } catch {

                result =
                responseText;
            }
        }

        console.log(result);

        if (response.ok) {

            if (
                saveBtn.textContent ===
                "Update"
            ) {

                alert(
                    "Skill Updated Successfully!"
                );

            } else {

                alert(
                    "Skill Added Successfully!"
                );
            }

            document
            .getElementById("roleForm")
            .reset();

            skillExistsMsg.textContent = "";

            saveBtn.textContent =
            "Save";
        }
        else {

            alert(
                "Failed to save Skill.\n" +
                JSON.stringify(result)
            );
        }

    }
    catch (error) {

        console.error(error);

        alert(
            "Unable to connect to Oracle APEX."
        );
    }
});
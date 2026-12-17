import asyncio
import sys
from datetime import date, datetime
from fastapi.testclient import TestClient

# Ensure UTF-8 output on Windows
sys.stdout.reconfigure(encoding='utf-8')

from main import app, _calculate_age, _format_volunteer_record
from database import init_db, get_supabase
from models import VolunteerCreate

def test_age_calculation():
    print("\n--- 1. Testing Age Calculation Unit Logic ---")
    today = date.today()

    # Born exactly 20 years ago today
    bday_exact = date(today.year - 20, today.month, today.day).strftime("%Y-%m-%d")
    age = _calculate_age(bday_exact)
    assert age == 20, f"Expected 20, got {age}"
    print(f"PASS: Exact birthday ({bday_exact}) -> Age {age}")

    # Birthday has NOT yet occurred this year (e.g., month = 12, day = 28 if today is earlier)
    # Let's test a known date in the future of the year:
    if today.month < 12:
        dob_future_month = f"{today.year - 25}-12-25"
        age_future = _calculate_age(dob_future_month)
        assert age_future == 24, f"Expected 24 (before birthday in calendar year), got {age_future}"
        print(f"PASS: Before birthday in year ({dob_future_month}) -> Age {age_future}")

    # Birthday has ALREADY occurred this year
    if today.month > 1:
        dob_past_month = f"{today.year - 30}-01-01"
        age_past = _calculate_age(dob_past_month)
        assert age_past == 30, f"Expected 30 (after birthday in calendar year), got {age_past}"
        print(f"PASS: After birthday in year ({dob_past_month}) -> Age {age_past}")

def test_volunteer_api():
    print("\n--- 2. Testing Volunteer Registration API & Validation ---")
    
    # Run DB init
    asyncio.run(init_db())
    client = TestClient(app)

    # Test A: Rejection of future date of birth
    future_dob = f"{date.today().year + 1}-05-15"
    payload_future = {
        "fullName": "भविष्यातील स्वयंसेवक",
        "dateOfBirth": future_dob,
        "phone": "9876543210",
        "email": "future@example.com",
        "district": "पुणे",
        "occupation": "इंजिनिअर",
    }
    res_future = client.post("/api/volunteers", json=payload_future)
    assert res_future.status_code == 422, f"Expected 422 for future DOB, got {res_future.status_code}"
    print("PASS: Future Date of Birth rejected with HTTP 422.")

    # Test B: Rejection of empty or whitespace occupation
    payload_blank_occ = {
        "fullName": "प्रवीण माने",
        "dateOfBirth": "1998-04-10",
        "phone": "9876543211",
        "email": "praveen@example.com",
        "district": "सातारा",
        "occupation": "   ",  # Whitespace only
    }
    res_blank_occ = client.post("/api/volunteers", json=payload_blank_occ)
    assert res_blank_occ.status_code == 422, f"Expected 422 for blank occupation, got {res_blank_occ.status_code}"
    print("PASS: Empty/whitespace Occupation rejected with HTTP 422.")

    # Test C: Rejection of missing occupation
    payload_no_occ = {
        "fullName": "प्रवीण माने",
        "dateOfBirth": "1998-04-10",
        "phone": "9876543211",
        "email": "praveen2@example.com",
        "district": "सातारा",
    }
    res_no_occ = client.post("/api/volunteers", json=payload_no_occ)
    assert res_no_occ.status_code == 422, f"Expected 422 for missing occupation, got {res_no_occ.status_code}"
    print("PASS: Missing Occupation rejected with HTTP 422.")

    # Test D: Successful registration WITHOUT availability
    # And server calculates correct age regardless of any client 'age' supplied
    test_dob = "2000-06-15"
    expected_age = _calculate_age(test_dob)
    payload_valid = {
        "fullName": "संभाजी तानाजी कदम",
        "dateOfBirth": test_dob,
        "age": 99,  # Client tries to send bogus age 99; server MUST ignore and calculate true age!
        "phone": "9822001122",
        "email": "sambhaji.kadam@example.com",
        "district": "कोल्हापूर",
        "occupation": "इतिहास संशोधक व प्राध्यापक",
        "interests": ["trek", "conservation"],
        "trekkingExperience": "अनुभवी (नियमित)",
        "about": "किल्ले संवर्धन आणि शिवकालीन वास्तुकला अभ्यास.",
        # NOTE: availability is completely omitted!
    }
    res_valid = client.post("/api/volunteers", json=payload_valid)
    assert res_valid.status_code == 201, f"Expected 201, got {res_valid.status_code}: {res_valid.text}"
    data = res_valid.json()
    assert "id" in data
    registered_id = data["id"]
    print(f"PASS: Volunteer registered successfully! ID: {registered_id}")

    # Test E: Verify in database and GET /api/volunteers
    res_list = client.get("/api/volunteers")
    assert res_list.status_code == 200
    vols = res_list.json()
    new_vol = next((v for v in vols if v["id"] == registered_id), None)
    assert new_vol is not None, "Registered volunteer not found in list"
    assert new_vol["date_of_birth"] == test_dob, f"Expected DOB {test_dob}, got {new_vol['date_of_birth']}"
    assert new_vol["age"] == expected_age, f"Expected calculated age {expected_age}, got {new_vol['age']}"
    assert new_vol["occupation"] == "इतिहास संशोधक व प्राध्यापक"
    assert new_vol["availability"] is None
    print(f"PASS: GET /api/volunteers confirmed date_of_birth={new_vol['date_of_birth']}, server-calculated age={new_vol['age']} (client age 99 was disregarded).")

    # Clean up test row
    client.delete(f"/api/volunteers/{registered_id}")
    print("PASS: Test volunteer cleaned up.")

if __name__ == "__main__":
    test_age_calculation()
    test_volunteer_api()
    print("\nALL BACKEND & DATABASE TESTS PASSED SUCCESSFULLY! ✅")

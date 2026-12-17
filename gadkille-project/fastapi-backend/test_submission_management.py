import asyncio
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import database
import import_all_dinvishesh
from main import app


class VercelRuntimeTests(unittest.TestCase):
    def test_local_data_uses_temporary_directory_on_vercel(self):
        with patch.object(database, "IS_VERCEL_RUNTIME", True):
            self.assertEqual(
                database._local_data_dir(),
                Path(tempfile.gettempdir()) / "gadkille",
            )

    def test_vercel_startup_requires_supabase_credentials(self):
        with patch.dict(os.environ, {"SUPABASE_URL": ""}):
            with (
                patch.object(database, "IS_VERCEL_RUNTIME", True),
                patch.object(database, "_has_real_supabase_key", return_value=False),
            ):
                with self.assertRaisesRegex(RuntimeError, "SUPABASE_URL"):
                    asyncio.run(database.init_db())

    def test_vercel_startup_requires_supabase_package(self):
        with (
            patch.dict(os.environ, {"SUPABASE_URL": "https://project.supabase.co"}),
            patch.object(database, "IS_VERCEL_RUNTIME", True),
            patch.object(database, "_has_real_supabase_key", return_value=True),
            patch.object(database, "create_client", None),
        ):
            with self.assertRaisesRegex(RuntimeError, "supabase package"):
                asyncio.run(database.init_db())

    def test_vercel_storage_does_not_report_ephemeral_upload_as_success(self):
        with patch.object(database, "IS_VERCEL_RUNTIME", True):
            bucket = database._ResilientStorageBucket(None, "images")
            with self.assertRaisesRegex(RuntimeError, "not durable"):
                bucket.upload("gallery/test.jpg", b"test")


class SubmissionManagementTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory(prefix="gadkille-submissions-")
        self.original_db_path = database.LOCAL_DB_PATH
        self.original_create_client = database.create_client
        self.original_has_real_key = database._has_real_supabase_key
        self.original_local_conn = database._local_conn
        self.original_supabase_client = database._supabase_client
        self.original_importer = import_all_dinvishesh.run_all_imports

        database.LOCAL_DB_PATH = Path(self.temp_dir.name) / "test.db"
        database.create_client = None
        database._has_real_supabase_key = lambda: False
        database._local_conn = None
        database._supabase_client = None
        import_all_dinvishesh.run_all_imports = lambda: None

        self.client = TestClient(app)
        self.client.__enter__()

    def tearDown(self):
        self.client.__exit__(None, None, None)
        database.LOCAL_DB_PATH = self.original_db_path
        database.create_client = self.original_create_client
        database._has_real_supabase_key = self.original_has_real_key
        database._local_conn = self.original_local_conn
        database._supabase_client = self.original_supabase_client
        import_all_dinvishesh.run_all_imports = self.original_importer
        self.temp_dir.cleanup()

    def test_public_submissions_are_available_for_admin_edit_and_delete(self):
        volunteer = self.client.post(
            "/api/volunteers",
            json={
                "fullName": "Test Volunteer",
                "dateOfBirth": "2000-01-02",
                "phone": "9000000000",
                "email": "volunteer@example.com",
                "occupation": "Student",
            },
        )
        self.assertEqual(volunteer.status_code, 201, volunteer.text)
        volunteer_id = volunteer.json()["id"]
        volunteer_list = self.client.get("/api/volunteers?limit=500").json()
        self.assertEqual(next(row for row in volunteer_list if row["id"] == volunteer_id)["district"], "")
        updated_volunteer = self.client.put(
            f"/api/volunteers/{volunteer_id}",
            json={
                "fullName": "Updated Volunteer",
                "dateOfBirth": "2000-01-02",
                "phone": "9000000001",
                "email": "volunteer@example.com",
                "district": "Pune",
                "occupation": "Researcher",
            },
        )
        self.assertEqual(updated_volunteer.status_code, 200, updated_volunteer.text)
        self.assertEqual(updated_volunteer.json()["full_name"], "Updated Volunteer")
        self.assertEqual(self.client.delete(f"/api/volunteers/{volunteer_id}").status_code, 200)

        contact = self.client.post(
            "/api/contact",
            json={
                "fullName": "Test Contact",
                "email": "contact@example.com",
                "subject": "Original",
                "message": "Original message",
            },
        )
        self.assertEqual(contact.status_code, 201, contact.text)
        contact_id = contact.json()["id"]
        self.assertTrue(any(row["id"] == contact_id for row in self.client.get("/api/contacts?limit=500").json()))
        updated_contact = self.client.put(
            f"/api/contacts/{contact_id}",
            json={
                "fullName": "Updated Contact",
                "email": "contact@example.com",
                "subject": "Updated",
                "message": "Updated message",
                "status": "read",
            },
        )
        self.assertEqual(updated_contact.status_code, 200, updated_contact.text)
        self.assertEqual(updated_contact.json()["status"], "read")
        self.assertEqual(self.client.delete(f"/api/contacts/{contact_id}").status_code, 200)

        event = self.client.post(
            "/api/events",
            json={
                "title": "Registration Test",
                "date": "2026-10-15",
                "location": "Test Fort",
                "district": "Pune",
                "capacity": 20,
            },
        )
        self.assertEqual(event.status_code, 201, event.text)
        registration = self.client.post(
            "/api/events/register",
            json={
                "eventId": event.json()["id"],
                "eventTitle": event.json()["title"],
                "fullName": "Test Participant",
                "phone": "9000000002",
                "email": "participant@example.com",
                "participantsCount": 2,
                "emergencyContact": "9000000003",
            },
        )
        self.assertEqual(registration.status_code, 201, registration.text)
        registration_id = registration.json()["id"]
        self.assertTrue(
            any(
                row["id"] == registration_id
                for row in self.client.get("/api/events/registrations?limit=500").json()
            )
        )
        updated_registration = self.client.put(
            f"/api/events/registrations/{registration_id}",
            json={
                "fullName": "Updated Participant",
                "phone": "9000000004",
                "email": "participant@example.com",
                "emergencyContact": "9000000005",
            },
        )
        self.assertEqual(updated_registration.status_code, 200, updated_registration.text)
        self.assertEqual(updated_registration.json()["full_name"], "Updated Participant")
        self.assertEqual(self.client.delete(f"/api/events/registrations/{registration_id}").status_code, 200)
        self.assertEqual(self.client.get("/api/events").json()[0]["registered"], 0)

    def test_public_and_manual_donations_share_admin_totals(self):
        before = self.client.get("/api/admin/stats").json()
        public_donation = self.client.post(
            "/api/donations",
            json={
                "donorName": "Public Test Donor",
                "email": "public@example.com",
                "amount": 51,
                "projectName": "Test Project",
                "paymentMethod": "UPI",
            },
        )
        self.assertEqual(public_donation.status_code, 201, public_donation.text)
        public_id = public_donation.json()["id"]
        manual_donation = self.client.post(
            "/api/admin/donations",
            json={
                "donorName": "Manual Test Donor",
                "amount": 29,
                "purpose": "Test Project",
                "paymentMethod": "Cash",
                "verificationStatus": "approved",
                "isPublished": True,
            },
        )
        self.assertEqual(manual_donation.status_code, 201, manual_donation.text)

        after = self.client.get("/api/admin/stats").json()
        self.assertEqual(after["totalDonationsCount"], before["totalDonationsCount"] + 2)
        self.assertEqual(after["totalDonationsAmount"], before["totalDonationsAmount"] + 80)
        self.assertTrue(
            any(
                row["id"] == public_id
                for row in self.client.get("/api/admin/donations?limit=1000").json()
            )
        )
        updated = self.client.put(
            f"/api/admin/donations/{public_id}",
            json={"donorName": "Updated Public Donor", "amount": 61},
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["donor_name"], "Updated Public Donor")


if __name__ == "__main__":
    unittest.main()

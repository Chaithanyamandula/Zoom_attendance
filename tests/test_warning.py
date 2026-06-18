"""
EduTrack — Attendance Warning Tests
"""
import pytest
from app.models import RegisteredStudent, Course

def login(client, email="test@test.edu", password="testpass123"):
    return client.post("/login", data={"email": email, "password": password}, follow_redirects=True)

def test_warn_student(client, db, professor, sample_students, app):
    # 1. Setup course, link student inside app context
    with app.app_context():
        from app.extensions import db as _db
        course = Course(code="CS301", name="CS Course", professor_id=professor.id)
        _db.session.add(course)
        _db.session.commit()
        course_id = course.id
        
        student = RegisteredStudent.query.first()
        student.course_id = course_id
        _db.session.add(student)
        _db.session.commit()
        student_id = student.id
        student_email = student.email

    # 2. Log in
    login(client)

    # 3. Select the course via client
    res_select = client.get(f"/courses/{course_id}/select", follow_redirects=True)
    assert res_select.status_code == 200
    
    # 4. Send warn POST request
    from app.extensions import mail
    with app.app_context():
        with mail.record_messages() as outbox:
            res = client.post(f"/students/{student_id}/warn")
            assert res.status_code == 200
            data = res.get_json()
            assert data["success"] is True
            assert len(outbox) == 1
            assert outbox[0].subject == f"ZoomFlow Attendance Warning: CS301"
            assert student_email in outbox[0].recipients

def test_bulk_warn_students(client, db, professor, sample_students, app):
    # 1. Setup course, link students and set high risk inside app context FIRST
    with app.app_context():
        from app.extensions import db as _db
        course = Course(code="CS301", name="CS Course", professor_id=professor.id)
        _db.session.add(course)
        _db.session.commit()
        course_id = course.id
        
        # Link students to course
        students = RegisteredStudent.query.all()
        for s in students:
            s.course_id = course_id
            _db.session.add(s)
        _db.session.commit()
        
        # Set a student as high risk
        student = RegisteredStudent.query.first()
        student.risk_label = "high"
        _db.session.add(student)
        _db.session.commit()
        student_email = student.email

    # 2. Log in
    login(client)
    
    # 3. Select the course via client
    res_select = client.get(f"/courses/{course_id}/select", follow_redirects=True)
    assert res_select.status_code == 200
    
    # 4. Trigger bulk warn
    from app.extensions import mail
    with app.app_context():
        with mail.record_messages() as outbox:
            res = client.post("/students/bulk-warn")
            assert res.status_code == 200
            data = res.get_json()
            assert data["success"] is True
            assert data["count"] == 1
            assert len(outbox) == 1
            assert student_email in outbox[0].recipients

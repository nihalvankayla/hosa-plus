import assert from 'node:assert/strict'
import test from 'node:test'
import { isSchoolEmail } from '../src/lib/schoolEmail.js'

test('school emails are caught', () => {
  ;['123456@northk12.org', 'a@k12.nc.us', 'a@student.wake.k12.va.us', 'A@KatyISD.org ', 'a@students.lincolnschools.org', 'a@lincolnschools.net', 'a@university.edu', 'a@mail.college.edu', 'a@school.edu.au', 'a@academy.sch.uk', 'a@stu.northside.org']
    .forEach((email) => assert.ok(isSchoolEmail(email), email))
})
test('personal emails are never blocked', () => {
  ;['maya@gmail.com', 'maya@icloud.com', 'k12fan@gmail.com', 'student@outlook.com', 'school.kid@yahoo.com', 'a@protonmail.com', 'a@hotmail.co.uk', 'a@aol.com', 'a@me.com', 'a@comcast.net', 'a@att.net', 'a@live.com', 'a@proton.me', 'a@fastmail.com', 'a@tisdale.com', 'a@wisdom.net', '', 'notanemail']
    .forEach((email) => assert.ok(!isSchoolEmail(email), email))
})

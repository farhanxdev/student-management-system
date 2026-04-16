import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; 
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function GET() {
    try {
        // 1. Authenticate the student via secure cookie
        const cookieStore = await cookies();
        const token = cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Force TypeScript to treat this as a guaranteed string
        const secret = process.env.JWT_SECRET as string;
        if (!secret) throw new Error('JWT_SECRET is missing');

        const decoded = jwt.verify(token, secret) as { uid: string, role: string };
        const studentId = decoded.uid;

        // 2. Fetch the student's official profile details
        const studentDoc = await adminDb.collection('users').doc(studentId).get();
        const studentProfile = studentDoc.exists ? studentDoc.data() : {};

        // 3. Fetch the student's active enrollments
        const enrollmentsSnap = await adminDb.collection('enrollments')
            .where('studentId', '==', studentId)
            .where('status', '==', 'enrolled')
            .get();

        // EARLY RETURN: If they have no courses, still return their full profile!
        if (enrollmentsSnap.empty) {
            return NextResponse.json({ 
                courses: [],
                announcements: [], // Include empty array for announcements here too
                studentProfile: {
                    name: studentProfile?.name || 'Student',
                    email: studentProfile?.email || '', 
                    phone: studentProfile?.phone || '', 
                    profilePicture: studentProfile?.profilePicture || null, 
                    faculty: studentProfile?.faculty || 'Unassigned Faculty',
                    program: studentProfile?.program || 'Undeclared Program'
                }
            }, { status: 200 });
        }

        // 4. Fetch the actual course details to get the schedule (Times, Days, Locations)
        const courseIds = enrollmentsSnap.docs.map(doc => doc.data().courseId);

        // Fetch all corresponding courses in parallel
        const coursePromises = courseIds.map(id => adminDb.collection('courses').doc(id).get());
        const courseDocs = await Promise.all(coursePromises);

        // Create a map of live course details for quick lookup
        const courseDetailsMap: Record<string, any> = {};
        courseDocs.forEach(doc => {
            if (doc.exists) courseDetailsMap[doc.id] = doc.data();
        });

        // 5. Merge everything together: Enrollments + Grades + Schedule Data
        const courses = enrollmentsSnap.docs.map(doc => {
            const data = doc.data();
            const liveCourseData = courseDetailsMap[data.courseId] || {};

            return {
                id: doc.id,
                courseId: data.courseId as string,
                courseName: data.courseName as string,
                semester: data.semester as string,
                grade: (data.grade as string) || null, // Extracting the grade
                meetingDays: liveCourseData.meetingDays || 'TBA', // Extracting schedule
                meetingTime: liveCourseData.meetingTime || 'TBA',
                location: liveCourseData.location || 'TBA',
                attendance: { present: 0, absent: 0, late: 0 } // Initializing attendance tracker
            };
        });

        // 6. Fetch attendance records for these specific courses
        const attendanceSnap = await adminDb.collection('attendance')
            .where('courseId', 'in', courseIds.slice(0, 10)) // Using slice to prevent Firebase limits if > 10 courses
            .get();

        // 7. Calculate attendance stats for this specific student
        attendanceSnap.forEach(doc => {
            const data = doc.data();
            // Find the specific student's record in the daily attendance array
            const studentRecord = data.records?.find((r: any) => r.studentId === studentId);

            if (studentRecord) {
                // Find the matching course in our array and increment the correct stat
                const courseIndex = courses.findIndex(c => c.courseId === data.courseId);
                if (courseIndex !== -1) {
                    const status = studentRecord.status.toLowerCase();
                    if (status === 'present') courses[courseIndex].attendance.present++;
                    if (status === 'absent') courses[courseIndex].attendance.absent++;
                    if (status === 'late') courses[courseIndex].attendance.late++;
                }
            }
        });

        // 7.5 NEW: Fetch Announcements for enrolled courses
        let announcements: any[] = [];
        if (courseIds.length > 0) {
            const announcementsSnap = await adminDb.collection('announcements')
                .where('courseId', 'in', courseIds.slice(0, 10)) // Grabs posts for their classes!
                .get();

            announcements = announcementsSnap.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                // Sort newest first
                .sort((a: any, b: any) => new Date(b.datePosted).getTime() - new Date(a.datePosted).getTime());
        }

        // 8. FINAL RETURN: The massive, unified dataset including the full profile AND announcements
        return NextResponse.json({
            courses,
            announcements, // Send the announcements to the frontend!
            studentProfile: {
                name: studentProfile?.name || 'Student',
                email: studentProfile?.email || '', 
                phone: studentProfile?.phone || '', 
                profilePicture: studentProfile?.profilePicture || null, 
                faculty: studentProfile?.faculty || 'Unassigned Faculty',
                program: studentProfile?.program || 'Undeclared Program'
            }
        }, { status: 200 });

    } catch (error) {
        console.error('Error fetching student dashboard:', error);
        return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 });
    }
}
import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/src/lib/firebaseAdmin';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary securely using environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});


export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    
    // Fetch the user's document directly from Firestore
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ profile: userDoc.data() }, { status: 200 });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}


export async function POST(request: Request) {
  try {
    const { name, phone, base64Image } = await request.json();

    // 1. Authenticate the User
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    const userId = decoded.uid;

    let profilePicUrl = null;

    // 2. Upload to Cloudinary (if an image was provided)
    if (base64Image) {
      // Cloudinary handles base64 strings beautifully
      const uploadResponse = await cloudinary.uploader.upload(base64Image, {
        folder: 'university_profiles', // Keeps your Cloudinary dashboard organized
        transformation: [
          { width: 400, height: 400, gravity: "face", crop: "fill" }, // Auto-crops to the user's face!
          { fetch_format: "auto", quality: "auto" } // Optimizes file size
        ]
      });
      profilePicUrl = uploadResponse.secure_url;
    }

    // 3. Prepare the update payload
    const firestoreUpdate: any = { name };
    if (phone) firestoreUpdate.phone = phone;
    if (profilePicUrl) firestoreUpdate.profilePicture = profilePicUrl;

    // 4. Update Firestore Database
    await adminDb.collection('users').doc(userId).update(firestoreUpdate);

    // 5. Update Firebase Authentication (so the global user object matches)
    const authUpdate: any = { displayName: name };
    if (profilePicUrl) authUpdate.photoURL = profilePicUrl;
    await adminAuth.updateUser(userId, authUpdate);

    return NextResponse.json({ 
      success: true, 
      message: 'Profile updated successfully!',
      photoUrl: profilePicUrl 
    }, { status: 200 });

  } catch (error: any) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update profile' }, { status: 500 });
  }
}
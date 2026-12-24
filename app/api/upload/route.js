import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { imageDataUrl, folder = "gym-members" } = await req.json();
    if (!imageDataUrl || typeof imageDataUrl !== "string") {
      return NextResponse.json({ error: "Image data is required." }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto
        .createHash("sha1")
        .update(paramsToSign)
        .digest("hex");

      const formData = new FormData();
      formData.append("file", imageDataUrl);
      formData.append("folder", folder);
      formData.append("timestamp", String(timestamp));
      formData.append("api_key", apiKey);
      formData.append("signature", signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.secure_url) {
        return NextResponse.json(
          { error: uploadJson.error?.message || "Cloudinary upload failed." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        url: uploadJson.secure_url,
        storage: "cloudinary",
      });
    }

    // Fallback: return already-compressed lightweight image (~8 KB)
    return NextResponse.json({
      url: imageDataUrl,
      storage: "compressed-inline",
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}

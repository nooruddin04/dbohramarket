const sharp = require("sharp");
const { Octokit } = require("@octokit/rest");

exports.handler = async (event, context) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    };
  }

  try {
    const { fileName, fileBase64 } = JSON.parse(event.body);
    if (!fileName || !fileBase64) {
      return {
        statusCode: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ error: "Missing fileName or fileBase64" }),
      };
    }

    const imageBuffer = Buffer.from(fileBase64.split(",")[1] || fileBase64, "base64");
    const webpBuffer = await sharp(imageBuffer)
      .webp({ quality: 80 })
      .toBuffer();

    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const owner = "nooruddin04";
    const repo = "MumineenMarket-images";
    const branch = "media";  // **use media branch**
    const path = `${fileName.endsWith(".webp") ? fileName : fileName + ".webp" }`;

    // Try to get existing file SHA (if updating)
    let sha;
    try {
      const { data } = await octokit.repos.getContent({
        owner,
        repo,
        path,
        ref: branch
      });
      sha = data.sha;
    } catch (err) {
      sha = undefined;
    }

    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message: `Upload ${path}`,
      content: webpBuffer.toString("base64"),
      branch,
      sha
    });

    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;

    return {
      statusCode: 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ url: rawUrl }),
    };
  } catch (error) {
    console.error("Upload failed:", error);
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ error: error.message }),
    };
  }
};

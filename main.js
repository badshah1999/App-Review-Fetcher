const fs = require('fs');
const os = require('os');
const path = require('path');
const csv = require("csv-parser");
const appStore = require('app-store-scraper');
const gplay = require('google-play-scraper').default;

function getTimestamp() {
  const now = new Date();

  const pad = (n) => n.toString().padStart(2, '0');

  const day = pad(now.getDate());
  const month = pad(now.getMonth() + 1);
  const year = now.getFullYear();

  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `${day}${month}${year}_${hours}${minutes}${seconds}`;
}

async function csvGenerator(appName, reviews, type) {
    const data = type == "GOOGLE" ? reviews.data : reviews;
    let csv;
    if(!data)
    {
        csv = "No Reviews to Display.\n"
    }
    else
    {
      csv = "username,date,version,rating,review,replyDate,replyText,url\n";
      data.forEach(r => {
        const row = [
         r.userName,
         type == "GOOGLE" ? r.date : r.updated,
         r.version || "",
         r.score || "",
         `"${r.text.replace(/"/g, '""')}"` || "",
         r.replyDate || "",
         `"${r.replyText?.replace(/"/g, '""') || ""}"`,
         r.url
        ].join(",");
        csv += row + "\n";
      });
    }
    
    const filePath = type == "GOOGLE" ? path.join(os.homedir(), "Downloads", `${getTimestamp()}_${appName}_google_reviews.csv`)
                                      : path.join(os.homedir(), "Downloads", `${getTimestamp()}_${appName}_apple_reviews.csv`)
    fs.writeFileSync(filePath, csv);
    console.log("CSV saved at:", filePath);
}

async function fetchAppleAppReviews(appName, appId, limit) {
  try {
    let allReviews = [];
    for (let page = 1; page <= limit; page++) {
      const reviews = await appStore.reviews({
        id: appId,
        country: 'au', 
        sort: appStore.sort.RECENT,
        page: page
      });

      if (!reviews.length) break;
      allReviews = allReviews.concat(reviews);
    }
    csvGenerator(appName, allReviews, "APPLE");
  } catch (e) {
    console.error("Error fetching reviews:", e);
  }
}

async function fetchGoogleAppReviews(appName, packageName, limit) {
  try {
    const reviews = await gplay.reviews({
      appId: packageName,
      sort: gplay.sort?.NEWEST || 2,
      num: limit
    });
    csvGenerator(appName, reviews, "GOOGLE");
  } catch (e) {
    console.error("Error fetching Google reviews:", e);
  }
}

async function main() {
  const results = [];

  fs.createReadStream(path.join(__dirname, "apps.csv"))
    .pipe(csv())
    .on("data", (data) => results.push(data))
    .on("end", async () => {

      for (const row of results) {
        const appName = row.appName;
        const appleAppId = row.appleAppId;
        const googlePackageName = row.googlePackageName;

        if (appleAppId) {
          await fetchAppleAppReviews(appName, appleAppId, 10);
        }

        if (googlePackageName) {
          await fetchGoogleAppReviews(appName, googlePackageName, 500);
        }
      }
    });
}

main();
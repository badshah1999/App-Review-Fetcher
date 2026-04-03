const fs = require('fs');
const os = require('os');
const path = require('path');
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

async function csvGenerator(reviews, type) {
    const data = reviews.data;
    let csv;

    if(!data)
    {
        csv = "No Reviews to Display.\n"
    }
    else
    {
        csv = "username,date,version,text,url\n";
        data.forEach(r => {
            const row = [
            r.userName,
            r.date,
            r.version,
            `"${r.text.replace(/"/g, '""')}"`,
            r.url
        ].join(",");
        csv += row + "\n";
      });
    }
    
    const filePath = type == "GOOGLE" ? path.join(os.homedir(), "Downloads", `${getTimestamp()}_google_reviews.csv`)
                                      : path.join(os.homedir(), "Downloads", `${getTimestamp()}_apple_reviews.csv`)
    fs.writeFileSync(filePath, csv);
    console.log("CSV saved at:", filePath);
}

async function fetchAppleAppReviews(appId, limit) {
  try {
    const reviews = await appStore.reviews({
      id: appId, 
      sort: appStore.sort.RECENT,
      page: limit
    });
    csvGenerator(reviews, "APPLE");
  } catch (error) {
    console.error("Error fetching reviews:", error);
  }
}

async function fetchGoogleAppReviews(packageName, limit) {
  try {
    const reviews = await gplay.reviews({
      appId: packageName,
      sort: gplay.sort?.NEWEST || 2,
      num: limit
    });
    csvGenerator(reviews, "GOOGLE");
  } catch (error) {
    console.error("Error fetching Google reviews:", error);
  }
}

async function main() {
  const appleAppId = 710017344;
  const googlePackageName = "com.appfactory.tmb";

  await fetchAppleAppReviews(appleAppId, 10);
  await fetchGoogleAppReviews(googlePackageName, 100);
}

main();
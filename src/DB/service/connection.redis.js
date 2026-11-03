import { createClient } from "redis"

 export const redis_client = createClient({
    url: "rediss://default:AaraAAIgcDE0ZWYzMGJmNTFiOTE0ZjJjYmY4ZTRhZTBiOTY0YjAxMw@elegant-cardinal-43738.upstash.io:6379"
});

export default async function connectionRedis() {
    try {
        await redis_client.connect();
        console.log("Redis Connected Successfully");
    } catch (error) {
        console.log("Redis Connected Failed");
    }
}
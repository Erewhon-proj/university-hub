import { createApiClient } from "./client";

describe("createApiClient", () => {
  it("reads the health of the backend at the given address", async () => {
    // arrange
    const fakeFetch = jest.fn(
      async (_request: Request) =>
        new Response(JSON.stringify({ status: "ok" }), {
          headers: { "Content-Type": "application/json" },
        }),
    );
    const client = createApiClient("http://192.168.1.10:8000", fakeFetch);

    // act
    const { data } = await client.GET("/health");

    // assert
    expect(fakeFetch.mock.calls[0][0].url).toBe("http://192.168.1.10:8000/health");
    expect(data).toEqual({ status: "ok" });
  });
});

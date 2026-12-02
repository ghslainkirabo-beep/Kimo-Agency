import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    frames=[int(x) for x in sys.argv[1].split(",")] if len(sys.argv)>1 else None
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":1080,"height":1920})
        await pg.goto("file:///tmp/reel/reel.html"); await pg.wait_for_function("window.ready===1")
        rng=frames if frames else range(780)
        for i in rng:
            await pg.evaluate(f"setT({i*1000/30})")
            await pg.screenshot(path=f"/tmp/reel/f{i:04d}.jpg",type="jpeg",quality=92)
        await b.close()
asyncio.run(main())

# Test runner image. The tag must match the @playwright/test version in package.json,
# so the browsers in the image fit the test runner.
FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /app

# Install dependencies first: Docker reuses this layer when only the tests change.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# CI mode (retries, no test.only) and all three browsers that the image ships.
ENV CI=true BROWSERS=all

# Arguments after the image name go to `playwright test`, for example:
#   docker run --rm --ipc=host --init playwright-portfolio --project=api
ENTRYPOINT ["npx", "playwright", "test"]

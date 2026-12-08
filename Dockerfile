FROM debian:bookworm
LABEL maintainer="Huan Li <huan@chatie.io>"

ENV DEBIAN_FRONTEND     noninteractive
ENV WECHATY_DOCKER      1
ENV LC_ALL              C.UTF-8
ENV NODE_ENV            $NODE_ENV
ENV NPM_CONFIG_LOGLEVEL warn

# Instal the 'apt-utils' package to solve the error 'debconf: delaying package configuration, since apt-utils is not installed'
# https://peteris.rocks/blog/quiet-and-unattended-installation-with-apt-get/
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    apt-utils \
    autoconf \
    automake \
    bash \
    build-essential \
    ca-certificates \
    chromium \
    coreutils \
    curl \
    ffmpeg \
    figlet \
    git \
    gnupg2 \
    jq \
    libgconf-2-4 \
    libtool \
    libxtst6 \
    moreutils \
    python3-dev \
    shellcheck \
    sudo \
    tzdata \
    vim \
    wget \
  && apt-get purge --auto-remove \
  && rm -rf /tmp/* /var/lib/apt/lists/*

RUN curl -sL https://deb.nodesource.com/setup_26.x | bash - \
    && apt-get update && apt-get install -y --no-install-recommends nodejs \
    && apt-get purge --auto-remove \
    && rm -rf /tmp/* /var/lib/apt/lists/*

WORKDIR /wechaty

# Node's WebAssembly trap handler can fail while stripping TypeScript under
# ARM64 QEMU. Use explicit bounds checks during the build, not at runtime.
ARG NODE_OPTIONS=--disable-wasm-trap-handler

# /wechaty is the monorepo root; the wechaty package is /wechaty/packages/wechaty.
# Install from the root lockfile with each workspace manifest in place.
COPY package.json package-lock.json ./
# One line per workspace listed in the root package.json.
COPY packages/scopelet/package.json ./packages/scopelet/
COPY packages/wechaty-token/package.json ./packages/wechaty-token/
COPY packages/wechaty-puppet/package.json ./packages/wechaty-puppet/
COPY packages/wechaty-puppet-mock/package.json ./packages/wechaty-puppet-mock/
# wechaty-grpc generates its stubs in its `prepare` script during `npm ci`,
# so it needs its whole folder (proto/, third-party/, scripts/), not only
# package.json.
COPY packages/wechaty-grpc ./packages/wechaty-grpc/
COPY packages/wechaty-puppet-service/package.json ./packages/wechaty-puppet-service/
COPY packages/wechaty-tck/package.json ./packages/wechaty-tck/
COPY packages/wechaty/package.json ./packages/wechaty/
RUN  npm ci \
  && rm -fr /tmp/* ~/.npm

COPY . .

RUN cd packages/wechaty \
  && ./scripts/generate-package-json.sh \
  && rm -f src/package-json.test.ts
ARG TARGETARCH
RUN  ([ "$TARGETARCH" != "amd64" ] || npm test) \
  && npm run dist \
  && for pkg in packages/*/package.json; do node scripts/pack-exports.ts prepare "$pkg"; done \
  && cd packages/wechaty \
  && npm link

# Pre-install the known external puppets (today wechaty-puppet-neo).
# Must be placed after `npm link`, or it will be all deleted by `npm link`
# The workspace puppets (wechaty-puppet-service, wechaty-puppet-mock) are
# skipped: `npm ci` has installed them already.
RUN  npm run puppet-install --workspace wechaty \
  && sudo rm -fr /tmp/* ~/.npm

#
# Enable ES Modules support #2232
#   See: https://github.com/wechaty/wechaty/issues/2232
#
RUN echo '{"type": "module"}' > /package.json

# Loading from node_modules Folders: https://nodejs.org/api/modules.html
# If it is not found there, then it moves to the parent directory, and so on, until the root of the file system is reached.
RUN  mkdir /node_modules \
  && ln -sfv /usr/lib/node_modules/*  /node_modules/ \
  && ln -sfv /wechaty/node_modules/*  /node_modules/ \
  && ([ -d /wechaty/packages/wechaty/node_modules ] && ln -sfv /wechaty/packages/wechaty/node_modules/* /node_modules/ || true) \
  && ln -sfnv /wechaty/packages/wechaty /node_modules/wechaty \
  && /wechaty/packages/wechaty/bin/clean-json.js /wechaty/tsconfig.base.json > /tsconfig.json \
  && echo 'Linked Wechaty & tsconfig.json to Global'

WORKDIR /bot

ENTRYPOINT  [ "/wechaty/packages/wechaty/bin/entrypoint.sh" ]
CMD        [ "" ]

#
# https://docs.docker.com/docker-cloud/builds/advanced/
# http://label-schema.org/rc1/
#
LABEL \
  org.label-schema.license="Apache-2.0" \
  org.label-schema.build-date="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
  org.label-schema.version="$DOCKER_TAG" \
  org.label-schema.schema-version="$(wechaty-version)" \
  org.label-schema.name="Wechaty" \
  org.label-schema.description="Wechat for Bot" \
  org.label-schema.usage="https://wechaty.js.org/docs/tutorials/docker" \
  org.label-schema.url="https://www.chatie.io" \
  org.label-schema.vendor="Chatie" \
  org.label-schema.vcs-ref="$SOURCE_COMMIT" \
  org.label-schema.vcs-url="https://github.com/wechaty/wechaty" \
  org.label-schema.docker.cmd="docker run -ti --rm wechaty/wechaty <code.js>" \
  org.label-schema.docker.cmd.test="docker run -ti --rm wechaty/wechaty test" \
  org.label-schema.docker.cmd.help="docker run -ti --rm wechaty/wechaty help" \
  org.label-schema.docker.params="WECHATY_TOKEN=token token from https://www.chatie.io, WECHATY_LOG=verbose Set Verbose Log, TZ='Asia/Shanghai' TimeZone"

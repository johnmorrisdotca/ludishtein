# Ubuntu with Node, Python and RapidFuzz, for the benchmarks on Linux. How to use it is in linux.sh, beside this file.
FROM ubuntu:24.04
ARG TARGETARCH
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends ca-certificates curl xz-utils libatomic1 python3 python3-venv
RUN curl -fsSL "https://nodejs.org/dist/v26.15.1/node-v26.15.1-linux-$([ "$TARGETARCH" = amd64 ] && echo x64 || echo arm64).tar.xz" | tar -xJ -C /usr/local --strip-components=1
RUN python3 -m venv /opt/python && /opt/python/bin/pip install -q RapidFuzz==4.0.1 numpy==2.5.5

# Base Image
FROM ubuntu:latest

# Metadata
LABEL maintainer="Admin"
LABEL description="Operation: DEADLOCK - Advanced Linux CTF"

# Prevent interactive prompts during build
ENV DEBIAN_FRONTEND=noninteractive

# 1. Install necessary Competitive Tools
# We purposefully assume 'man' is needed, and 'xxd' (vim-common), 'nc' (netcat)
RUN apt-get update && apt-get install -y \
    bash \
    vim \
    nano \
    python3 \
    git \
    zip \
    unzip \
    tar \
    gzip \
    bzip2 \
    netcat-openbsd \
    binutils \
    hexedit \
    bsdmainutils \
    diffutils \
    build-essential \
    man-db \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# 2. Create the Player User
# We create a user named 'player' so they aren't root (which would make it too easy)
RUN useradd -m -s /bin/bash player

# 3. Setup the Environment
WORKDIR /home/player

# 4. Copy the Setup Script
COPY ctf2026.sh /home/player/setup.sh

# 5. Execute Setup and Permissions
# We run the setup script, then ensure 'player' owns the files.
# We then delete the setup script so the player can't read the answers from it.
RUN chmod +x setup.sh && \
    ./setup.sh && \
    chown -R player:player /home/player/ctf_deadlock && \
    rm setup.sh

# 6. Customize the Shell Experience
# Add a welcome message to .bashrc
RUN echo 'echo "========================================="' >> /home/player/.bashrc && \
    echo 'echo "   OPERATION: DEADLOCK - COMPETITIVE     "' >> /home/player/.bashrc && \
    echo 'echo "========================================="' >> /home/player/.bashrc && \
    echo 'echo "Your mission starts in ~/ctf_deadlock"' >> /home/player/.bashrc && \
    echo 'echo "WARNING: Some scripts are destructive."' >> /home/player/.bashrc && \
    echo 'cd ~/ctf_deadlock' >> /home/player/.bashrc

# 7. Final Configuration
USER player
CMD ["/bin/bash"]
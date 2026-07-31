FROM nginx:alpine

# Install wget and bash for the scraping script
RUN apk add --no-cache wget bash

# Set working directory
WORKDIR /usr/share/nginx/html

# Copy the scraping script into the image
COPY spider.sh /usr/local/bin/spider.sh
RUN chmod +x /usr/local/bin/spider.sh

# The script will run when the container starts if the directory is empty
# or you can run it manually to refresh the cache

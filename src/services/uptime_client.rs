use std::error::Error as StdError;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr};

use laravel::http::client::reqwest::dns::{Addrs, Name, Resolve, Resolving};
use laravel::http::client::reqwest::redirect::{Action, Attempt, Policy};
use laravel::http::client::{self, Client, reqwest};
use laravel::prelude::*;

/// Sends monitor checks, refusing to reach private, loopback, or other non-public addresses.
pub struct UptimeClient {
    http: Client,
}

impl UptimeClient {
    pub fn new() -> Self {
        Self {
            http: Client::new()
                .timeout(10.seconds())
                .user_agent("Pingboard/1.0")
                .configure_transport(|transport: reqwest::ClientBuilder| {
                    transport
                        .no_proxy()
                        .dns_resolver(PublicResolver)
                        .redirect(Policy::custom(follow_public_redirects))
                }),
        }
    }

    /// The status code the URL answers with, or a short reason it couldn't be reached.
    pub async fn status(&self, url: &str) -> Result<u16, String> {
        if !is_public_url(url) {
            return Err("Not a public address".into());
        }

        // Status only: the body is never read, so a huge response can't exhaust memory.
        match self.http.get(url).stream().await {
            Ok(response) => Ok(response.status().as_u16()),
            Err(error) => Err(failure_reason(&error)),
        }
    }
}

fn failure_reason(error: &client::Error) -> String {
    let client::Error::Connection(connection) = error else {
        return "Invalid request".into();
    };
    if connection.is_timeout() {
        return "Timed out after 10 seconds".into();
    }

    let mut cause: Option<&(dyn StdError + 'static)> = Some(connection);
    while let Some(current) = cause {
        if current
            .downcast_ref::<std::io::Error>()
            .is_some_and(|io| io.kind() == std::io::ErrorKind::ConnectionRefused)
        {
            return "Connection refused".into();
        }
        let message = current.to_string();
        if message.contains("doesn't resolve to a public address") {
            return "Hostname doesn't resolve to a public address".into();
        }
        if message.starts_with("dns error") {
            return "DNS lookup failed".into();
        }
        if message.contains("certificate") {
            return "TLS certificate error".into();
        }
        if message.contains("redirect") {
            return "Redirected too many times or to a private address".into();
        }
        cause = current.source();
    }

    "Connection failed".into()
}

impl Default for UptimeClient {
    fn default() -> Self {
        Self::new()
    }
}

/// An http(s) URL whose host isn't a non-public IP literal; hostnames are checked when they resolve.
pub fn is_public_url(url: &str) -> bool {
    let Ok(url) = reqwest::Url::parse(url) else {
        return false;
    };

    if !matches!(url.scheme(), "http" | "https") {
        return false;
    }

    match url.host_str() {
        Some(host) => match host.trim_matches(['[', ']']).parse::<IpAddr>() {
            Ok(ip) => is_public_ip(ip),
            Err(_) => !host.eq_ignore_ascii_case("localhost") && !host.ends_with(".localhost"),
        },
        None => false,
    }
}

pub fn is_public_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => is_public_v4(ip),
        IpAddr::V6(ip) => match ip.to_ipv4_mapped() {
            Some(mapped) => is_public_v4(mapped),
            None => is_public_v6(ip),
        },
    }
}

fn is_public_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();

    !(ip.is_private()
        || ip.is_loopback()
        || ip.is_link_local()
        || ip.is_broadcast()
        || ip.is_documentation()
        || ip.is_unspecified()
        || ip.is_multicast()
        || a == 0
        || (a == 100 && (64..128).contains(&b))
        || (a == 192 && b == 0 && c == 0)
        || (a == 198 && (18..20).contains(&b))
        || a >= 240)
}

fn is_public_v6(ip: Ipv6Addr) -> bool {
    let [first, second, ..] = ip.segments();

    !(ip.is_loopback()
        || ip.is_unspecified()
        || ip.is_multicast()
        || (first & 0xfe00) == 0xfc00
        || (first & 0xffc0) == 0xfe80
        || (first == 0x2001 && second == 0x0db8)
        // NAT64 and 6to4 embed an IPv4 address that may be private...
        || (first == 0x0064 && second == 0xff9b)
        || first == 0x2002)
}

fn follow_public_redirects(attempt: Attempt) -> Action {
    if attempt.previous().len() >= 5 {
        attempt.error("too many redirects")
    } else if is_public_url(attempt.url().as_str()) {
        attempt.follow()
    } else {
        attempt.error("redirect to a non-public address")
    }
}

/// Resolves hostnames at connect time, so DNS can't point a checked hostname at an internal address.
struct PublicResolver;

impl Resolve for PublicResolver {
    fn resolve(&self, name: Name) -> Resolving {
        let host = name.as_str().to_owned();

        Box::pin(async move {
            let addrs: Vec<SocketAddr> = tokio::net::lookup_host((host.as_str(), 0))
                .await?
                .filter(|addr| is_public_ip(addr.ip()))
                .collect();

            if addrs.is_empty() {
                return Err(format!("{host} doesn't resolve to a public address").into());
            }

            Ok(Box::new(addrs.into_iter()) as Addrs)
        })
    }
}

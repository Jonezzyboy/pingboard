use std::net::IpAddr;

use app::services::{UptimeClient, is_public_ip, is_public_url};
use laravel::testing::prelude::*;

#[test]
fn only_public_ips_are_allowed() {
    let blocked = [
        "127.0.0.1",
        "10.1.2.3",
        "172.16.0.1",
        "192.168.1.1",
        "169.254.169.254",
        "100.64.0.1",
        "0.0.0.0",
        "255.255.255.255",
        "::1",
        "::",
        "fd00::1",
        "fe80::1",
        "::ffff:127.0.0.1",
        "::ffff:10.0.0.1",
        "64:ff9b::a00:1",
        "2002:7f00:1::",
    ];
    for ip in blocked {
        assert!(!is_public_ip(ip.parse::<IpAddr>().unwrap()), "{ip} should be blocked");
    }

    for ip in ["93.184.215.14", "1.1.1.1", "2606:4700:4700::1111"] {
        assert!(is_public_ip(ip.parse::<IpAddr>().unwrap()), "{ip} should be allowed");
    }
}

#[test]
fn only_public_http_urls_are_allowed() {
    for url in [
        "http://127.0.0.1",
        "http://[::1]:8080/",
        "http://169.254.169.254/latest/meta-data",
        "http://localhost:5432",
        "http://db.localhost",
        "file:///etc/passwd",
        "ftp://example.com",
        "not a url",
    ] {
        assert!(!is_public_url(url), "{url} should be blocked");
    }

    assert!(is_public_url("https://example.com/health"));
    assert!(is_public_url("http://1.1.1.1"));
}

#[laravel::test]
async fn checks_never_reach_internal_addresses(_app: Application) {
    let uptime = UptimeClient::new();

    for url in [
        "http://127.0.0.1:5432",
        "http://localhost:8000/up",
        "http://169.254.169.254/",
    ] {
        assert_eq!(uptime.status(url).await, None, "{url} should not be requested");
    }
}

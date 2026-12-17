# docs.mocklet.io: static documentation site.
# The gateway in harmockery (deploy/nomad/harmockery.nomad.hcl) finds this service
# by name and proxies docs.<public_domain> to it.
job "mocklet-docs" {
  datacenters = ["dc1"]
  namespace   = "production"
  type        = "service"

  group "web" {
    count = 1

    # Same node as the landing page (APP_NODE_ID in the production CI scope).
    constraint {
      attribute = "${node.unique.id}"
      value     = var.app_node_id
    }

    network {
      mode = "host"
      # Static port on the WireGuard network. The node firewall (wg-guard.nft)
      # lets only the gateway node reach the app node's 8080-8082 and 8084-8086.
      port "http" {
        host_network = "wg"
        static       = 8086
        to           = 8080
      }
    }

    service {
      name     = "mocklet-docs"
      port     = "http"
      provider = "nomad"

      check {
        name         = "healthz"
        type         = "http"
        path         = "/healthz"
        interval     = "10s"
        timeout      = "2s"
        address_mode = "host"
      }
    }

    update {
      max_parallel     = 1
      min_healthy_time = "10s"
      healthy_deadline = "2m"
      auto_revert      = true
    }

    task "docs" {
      driver = "docker"

      # The image is in a public registry, so the task needs no registry credentials.
      config {
        image = var.image
        ports = ["http"]
      }

      resources {
        cpu    = 100
        memory = 64
      }
    }
  }
}

variable "image" {
  type        = string
  description = "Container image of the docs site"
}

variable "app_node_id" {
  type        = string
  description = "Nomad node ID the docs site runs on"
}

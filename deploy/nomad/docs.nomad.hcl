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
      # Dynamic port on the WireGuard network: the gateway reads it from service discovery.
      port "http" {
        host_network = "wg"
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

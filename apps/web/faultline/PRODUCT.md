# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Faultline is a NauiLabs portfolio experience for visitors ranging from engineers and technical reviewers to people with no distributed-systems background. First-time visitors learn by doing: they interact immediately and receive short explanations in context, with deeper technical detail available on demand.

## Product Purpose

Faultline demonstrates how real systems fail and recover by letting visitors break and repair a small online shop. Success is an eye-catching, understandable experience in which visitors can see cause and effect, experiment with mitigations, and complete the Black Friday challenge with a score they can share.

## Positioning

Faultline is an executable systems lesson rather than a video or a scripted animation. Requests, congestion, timeouts, failures, and recovery emerge from a running model of the shop. Its first-person interaction is direct: select a service, introduce a fault, and observe the consequences propagate through the live diagram.

## Operating Context

The page opens on an online shop already handling traffic. Visitors crash, slow, or flood individual services; add mitigations such as retries, circuit breakers, caching, and replicas; and watch whether those choices help or backfire. The first version includes one challenge, Survive Black Friday, with a shareable result.

## Capabilities and Constraints

- The initial topology contains a gateway, orders, payments, a database, and a queue.
- The app runs entirely in the browser with no backend and no shared-package changes.
- The main visualization is a crisp, live 2D diagram, distinct from NauiLabs' 3D experiences.
- Accounts, saved systems, and a build-your-own editor are outside the first version.
- The approved design specifies a deterministic seeded simulation, a 100-point Black Friday score, and local native-share or clipboard summaries in `docs/superpowers/specs/2026-12-22-faultline-design.md`.
- Phone performance, keyboard access, and reduced motion must be addressed in the design.

## Brand Commitments

The product name is Faultline. It is a NauiLabs portfolio project. Its visual identity must be distinct from Beacon's operations dashboard and from Strata's 3D scene.

## Evidence on Hand

The shop, traffic, faults, and outcomes are synthetic. No customer data, external imagery, testimonials, benchmarks, or real production-system claims are available or needed.

## Product Principles

- Let visitors perform a meaningful action within seconds.
- Make every visible outcome traceable to the simulation model.
- Explain the concept beside the visitor's current action or selection.
- Allow plausible decisions to backfire; recovery is an experiment, not a prescribed answer.
- Make challenge results comparable and honestly derived from the run.

## Accessibility & Inclusion

The live system must be usable from a keyboard and understandable without relying on motion or colour alone. Reduced-motion behavior and a practical phone layout are first-version requirements.

# rosetta-tapestry

## Purpose

Compiles a receipt bundle into a tapestry tile that packages subject, evidence, and policy closure.

## Working Today

- produces tapestry tiles from receipt, subject, evidence, and policy CIDs
- records stable prefix, dynamic tail, required scope, and a simple token estimate

The compiler captures independent subject, stable-prefix and dynamic-tail list snapshots when constructing the existing content-addressed Tile. See [snapshot integrity and verification](../../docs/spec/TAPESTRY_SUBJECT_SNAPSHOT.md).

## Fixture Status

- executable
- currently used as packaging metadata inside the bootstrap flow

## Not Yet

- graph traversal
- retrieval planning
- optimization based on real corpus structure

## Roadmap

- grow the tapestry concept into a more powerful query and evidence-packaging primitive

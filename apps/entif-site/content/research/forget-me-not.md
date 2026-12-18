---
{
  'id': 'entif.research.forget-me-not',
  'slug': 'forget-me-not',
  'title': 'Forget Me Not: Akasha’s Memory Plane',
  'description': 'Governed cognitive metabolism, federated agentic memory, and persistent-state safety, with an experimental program for correction and authority.',
  'kind': 'research',
  'status': 'published',
  'published': '2026-11-13',
  'authors': ['Crates McDade'],
  'tags': ['research', 'agentic-memory', 'persistent-state', 'governance'],
  'projects': ['akasha', 'rosetta'],
  'routeTag': 'research',
  'report': 'NTF-2026-09',
  'evidenceCutoff': '2026-09-18',
  'featured': true,
  'noindex': false,
  'manuscript': 'research-assets/forget-me-not/ntf-2026-09.pdf',
  'version': '0.5.3',
}
---

# Forget Me Not: Akasha’s Memory Plane

## _Governed Cognitive Metabolism, Federated Agentic Memory, and Persistent-State Safety_

Crates McDade

Entif.AI Publication **NTF-2026-09**  
Published: November 13, 2026  
Evidence cutoff: September 18, 2026

Research posture: systems-and-safety synthesis, architecture proposal, and preregistered experimental program.

All provider-comparison and security experiments remain proposed; this paper reports no new completed runs.

# Abstract

Research on agent memory often begins with retrieval: how reliably does an agent recover a relevant fact, episode, preference or prior solution? A long-lived system must also contend with the consequences of retaining mistakes.

When an agent incorporates a misunderstood conversation into a reusable prompt, a successor that relies on the inaccurate summary inherits the error. It uses that account to decide what later evidence to retrieve and how to interpret it.

An agent that codifies a solution from one setting as a general skill creates a procedure that, when subsequently used, governs automation, delegation and even the production of new memories. Delayed memory poisoning exploits the same persistence deliberately, leaving malicious material dormant until its trigger is met.

After correcting the original record, the system still has to trace its influence. Embeddings, summaries, cached contexts, routing rules and procedures derived from its erroneous version all require reconsideration. Persistent memory is part of the machinery by which an organization changes its own state.

I use the term **governed cognitive metabolism** to describe the lifecycle through which persistent cognition creates, transforms, uses and retires its state.

The proposed architecture distinguishes source evidence, manifestations, provider projections, activation state, compiled context, procedures, actions and evaluations. The system traces each state to its origins and applies explicit rules for authority, scope, retention, promotion, invalidation and recovery.

Prompts, skills, policies, routing rules, tests, evaluators, templates and workflows belong within the scope of persistent-state safety when they steer later cognition, even if they never enter a vector database.

I've organized the proposed architecture around four domains. Mature external standards and specialized contracts govern their own semantics, while Rosetta supplies a common semantic and interoperability spine without absorbing every provider or policy concept.

Memory and context mechanisms remain replaceable operational projections, with Entif's protected orchestration governing provider selection, risk policy, experiments and implementation-specific optimization.

Guard, Lifecycle/Pruning/Revalidation, and Evaluation/Observability span all four domains. The system tracks execution trust zones independently of memory tier.

PAMSPEC already specifies a substantial persistent-state architecture and explicitly separates authoritative state from regenerable derived indexes \[X001, S2-051\].

Interoperability efforts include SAIHM, which remains an individual Internet-Draft, and the W3C AI Agent Memory Interoperability Community Group, which remains a community effort. Neither has the status of an adopted IETF or W3C standard \[X002, X003, S2-052, S2-053\].

PROV, ODRL, SHACL, and XACML already cover mature portions of lineage, policy and validation \[X004-X007\].

MCP provides resource and context transport without defining memory authority \[X008, S2-054, S2-068\]. Under current Rosetta governance, no new gap in Core semantics has been demonstrated. How far can we combine existing contracts before we need new semantics?

Combining contracts needn't mean distributing memory across providers. I propose to compare governed federation with a strong single provider, naive fusion of results from multiple providers and a unified governed substrate.

SurrealDB Agent Memory illustrates the unified approach by placing documents, graphs, vectors and records under one transaction and provenance boundary \[X015, S2-060\].

SuperLocalMemory, MemClaw, OpenViking, Microsoft Agent Framework, Hindsight, Graphiti, MuninnDB, LangMem, and other systems already cover substantial parts of the proposed architecture \[X012-X016, X021-X022, X037-X050, S2-061-S2-067\]. The experiments test whether federation's benefits justify its added complexity.

Whichever architecture the experiments favor, a record's source identity, manifestation, derived projection and persistence remain distinct dimensions, as do authority, confidence, salience, activation, retrieval eligibility, context inclusion and permission to act. A provider's admission decision confers no additional authority.

Unsafe content can survive projection, and provenance records origin without establishing truth. Even when each record is individually permissible, the system must authorize their combination across tenant, time, population, confidentiality, policy and epistemic role. Improved recall never compensates for a known violation of authority, scope, quarantine or join restrictions.

AgentPoison established under experimental conditions that long-term memory and retrieval stores are susceptible to poisoning \[X026\]. Research on sleeper memory and MemPoison extends this threat to delayed, compositional and trigger-conditioned activation \[X027, X029, S2-057, S2-058\].

PPMF formalizes the constraint that a lossy memory transformation must not amplify source authority \[X009, S2-055\]. Controlled provenance-sensitivity experiments show that untrusted evidence influences action despite its source label \[X010, S2-056\].

Governance Decay shows how context compaction removes constraints while task pressure survives \[X030, S2-059\]. These studies establish failure mechanisms that a persistent-state architecture must withstand. Their prevalence in ordinary deployments and the sufficiency of the proposed controls remain unmeasured.

To study recovery from stale state, I propose to compare periodic revalidation with precise event invalidation. The join restrictions give the earlier question about Core semantics a concrete test: does ordinary policy composition suffice to enforce join authorization without introducing new semantics?

I'll test whether analytical projections leak operational influence beyond quarantine and whether compiling recurring model reasoning into deterministic procedures loses rare but important exceptions. Held-out evaluations will measure the performance of bounded self-improvement.

A naturalistic million-record laboratory complements a controlled benchmark in which provider-specific adapters supply every system with the same frozen source events. Comparing retrieval quality alone would leave these safety questions unanswered, so I'll measure recovery, policy violations, stale state, context efficiency, operator burden and hard safety failures as well.

My central claim is that persistent machine cognition requires governed transformation, privilege separation and symmetric recovery in addition to retrieval quality. When the system corrects or retires a record, it must be able to trace and reconsider the consequences of having remembered it.

**Keywords:** agent memory, persistent cognition, context engineering, provenance, authority, memory poisoning, lifecycle governance, federated memory, context compilation, revalidation, agent safety, Rosetta Amalgam Protocol, Akasha.

# 1\. Memory makes consequences durable

A model misreads a conversation. Its summary carries the error into a profile, graph edge, procedure, routing rule or cached context package, and a later agent inherits it after the original evidence has left view.

Once an agent retrieves the erroneous state and acts on it, the results may influence later changes to procedure. Following that lineage through retrieval and correction brings together problems addressed in earlier Entif Technical Reports.

<a href="https://entif.ai/tags/research/2026/09/10/babel-fish-alien-mind/" target="_blank">ETR-2026-01</a> distinguished source observations, generated interpretations, retrieved material, receipts and other forms of evidence. It treated correction propagation and stale semantic memory as measurable problems \[<a href="https://entif.ai/tags/research/2026/09/10/babel-fish-alien-mind/" target="_blank">ETR-01</a>\].

Where might we be able to catch the scent of an elusive rogue AI agent?

The first two places I'd be watching like a hawk are where info changes hands between processes, and any blind spots where our logs are lacking, thus leaving shadowy corners in which to hide.

<a href="https://entif.ai/tags/research/2026/09/06/the-cost-of-learning-too-late/" target="_blank">ETR-2026-02</a> separated watermarking, steganography, subliminal learning and broader monitoring failures as distinct mechanisms \[<a href="https://entif.ai/tags/research/2026/09/06/the-cost-of-learning-too-late/" target="_blank">ETR-02</a>\].

<a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank">ETR-2026-03</a> described a human-directed recursive feedback process in AI development \[<a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank">ETR-03</a>\].

As information undergoes transformation, capability may survive even as provenance, authority ordering, scope, exceptions, uncertainty, correction state and process fidelity degrade, a problem examined in NTF-2026-16 \[NTF-16\].

NTF-2026-09 extends that work into persistence. Once the products of those transformations enter later cognition, they also influence the processes that produce the next generation of state.

The following recurrence keeps track of those organizational state transitions:

$$
{S}_{t+1}=F\left({{S}_{t},{M}_{t},{A}_{t},{O}_{t}}\right),
$$

$$
{M}_{t+1}=G\left({{M}_{t},{S}_{t},{A}_{t},{O}_{t}}\right),
$$

where ${S}_{t}$ is organizational cognitive state, ${M}_{t}$ persistent memory and procedure state, ${A}_{t}$ action, and ${O}_{t}$ observed consequence.

When the organization uses results produced under its current configuration to change prompts, models, evaluators, routing rules, workflows or memory policies, it changes the transition function itself:

$$
{F}_{t+1}=H\left({{F}_{t},{R}_{t}}\right),
$$

with ${R}_{t}$ denoting results produced under ${F}_{t}$.

The recurrence describes feedback within a human-directed organization. A mistaken premise shapes retrieval, the organization acts on the retrieved state, and its next observation reflects the change in its environment.

If the organization records that observation as memory without accounting for the part played by the mistaken premise, the original error enters the next decision cycle and influences later updates to procedure.

Greater competence at acting on a mistaken premise does nothing by itself to establish the premise's validity. <a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-2026-07</a> made a related institutional argument: an optimizer grows more competent while the objective it optimizes remains defective \[<a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-07</a>\]. We have to judge the validity of the state or objective separately from the optimizer's power.

An erroneous answer from a stateless invocation that leaves no persistent effects does not propagate through later stored state. A stateful organization that retains the error, transforms it, promotes it and routes later work through it creates descendants. The error has acquired causal persistence: correcting the original record does not by itself correct its descendants.

For this investigation, “**persistent state**” is state that survives an episode and influences later cognition, including model inputs, tool decisions, evaluations, routing choices, policy choices and procedures.

Conventional long-term stores remain central to this process. Fact records, graph edges, embeddings, summaries, profile fields, caches and retrieval traces all carry information between cognitive episodes, despite differences in their meanings and functions.

Even when an agent makes no database lookup, prompts, prompt fragments, skills, tests, routing rules and policies, context templates, evaluators and deterministic workflows steer its behavior. These procedural and contextual artifacts also carry information from earlier episodes.

Information from one episode survives in two forms if an agent's task summary becomes a reusable prompt and a skill it produces during the same run passes evaluation and enters the shared library.

When the router assigns a similar task to that skill, a later agent receives its instructions before encountering the original task and its constraints. A judgment that belonged to one episode now governs the next.

LangMem explicitly describes semantic, episodic and procedural memory, including prompt optimization and background memory formation \[X047\].

I want to understand how to govern these durable artifacts when epistemic defects pass between them over time. That requires tracking provenance and dependencies through promotion, revalidation and rollback.

In this failure model a source or observation enters the system, and transformations produce **derived state**. A later process activates or selects some of that state, which in turn changes a decision or another persistent artifact.

Security controls confined to acquisition leave transformation, activation and the resulting effects exposed.

AgentPoison demonstrated targeted backdoors in long-term memory and retrieval stores under evaluated agent conditions \[X026\]. The writes, retrieval and action need not occur in the same session: sleeper-memory work later demonstrated delayed writes, later retrieval and downstream action effects across separate sessions \[X027, S2-057\].

MemPoison extends the threat model to multi-record and trigger-conditioned corruption, where individually benign-looking records become harmful in combination \[X029, S2-058\].

A control that examines each record in isolation at acquisition never examines the combination the agent later activates. A safety analysis must follow the full chain of influence from source through transformation and activation to action.

_Governance Decay_ reports a failure in context management: the agent obeyed a policy with the full context, then violated it after compaction omitted it, without a change to the base model or tool layer \[X030, S2-059\]. In that benchmark, the model retained its understanding of the prohibition. Omission caused the failure.

Current agent systems use summarization and compaction to control costs. That means reducing costs involves a transformation inside the safety boundary.

A compressed context is a new representation with its own lineage and loss profile. Its authority remains bounded by the material it summarizes and the distinctions the transformation preserves.

**Cognitive metabolism** describes this flow through intake, transformation, storage, activation, context assembly, action, evaluation and subsequent state change. The analogy concerns the turnover and regulation of persistent state: a healthy system admits, transforms and uses state, then invalidates, repairs, archives or discards it as appropriate.

Keep every record forever and the archive fills with obsolete policies, revoked rights, poisoned inputs, superseded facts and confidential material long after their useful life. We need enough history to reconstruct a decision. Before reusing a record, the system checks its current authority, scope, validity and purpose.

The record of a revoked credential remains in the audit history, while the action gate rejects the credential on the next request. Preserving evidence of the credential's earlier use does not confer permission to use it again.

An agentic organization has to make that decision across roles, tenants, tools, privileges and data classes. Background workers, evaluators and infrastructure compound the problem as policies change, making the check more demanding than for a single-user assistant.

Even when a proposition remains factually correct, permission to use it depends on which agent needs it, for what purpose, at what time and under which jurisdiction.

Improving retrieval accuracy leaves those authorization decisions unresolved. Persistent cognition therefore requires a discipline for state transitions alongside retrieval quality. I propose a typed system of transitions in which each artifact's authority and operational privilege remain explicit as it persists and is reused.

For each material transition, the system records six things: which object changed, its sources, the governing authority, its scope, the transformation applied and the inverse path for later invalidation. That evidence has to survive the transition, regardless of which database, ontology or protocol implements the contract.

A unified substrate offers one way to meet that contract. SurrealDB Agent Memory argues for one ACID store, one reconciler, common provenance, tri-temporal state and no application-side stitching across stores \[X015, S2-060\].

SuperLocalMemory takes a different unified approach: it governs writes through an envelope, supports multiple retrieval mechanisms, scopes memory and uses compensating operations \[X014, S2-061\].

These systems give us unified comparators against which to measure the value of a federation of memory mechanisms, the proposed experimental treatment.

Across architectures with one store or many, the comparison tests whether an investigator can distinguish evidence from its derived representations, establish the authority for their activation and trace their effects on procedure. The investigator needs that lineage to audit later cognition and determine what requires correction.

![Figure 1. Cognitive metabolism pipeline and privilege crossings][image1]![Figure 1. Cognitive metabolism pipeline and privilege crossings][image2]

**\*Figure 1\.** Cognitive metabolism pipeline and privilege crossings.\*

# 2\. Evidence posture and research method

The primary sources are the author-approved canonical specification for NTF-2026-09 and the original ideation transcript. The specification defines the research object, architectural distinctions, hypotheses and claim boundaries \[P-SPEC\]. The transcript records the proposal to use a local Hermes laboratory for experiments with heterogeneous memory mechanisms \[P-CHAT-A\].

This paper combines a narrative synthesis grounded in those records and the cited technical evidence with a research prospectus. The technical evidence comes from literature, standards, first-party documentation and public implementations. The experimental program specifies the confirmatory work that follows.

The Agentic Memory & Mission Control Topic Corpus and the Entif Research Ingestion Tracker form the secondary corpus. These workbooks record source discovery, prior ingestion, taxonomy and research lineage \[S-CORPUS, S-TRACKER\]. Their summaries link to the source documents, which remain authoritative for the claims they support.

The tertiary corpus covers literature, standards, first-party system documentation, public implementations and incident reports reviewed through September 17, 2026\.

The evidence ledger distinguishes normative standards, peer-reviewed research, preprints, first-party capability documentation, project authority and author hypotheses.

A W3C Recommendation gives us mature semantics to work with. We need to inspect or test an implementation to establish whether it enforces that contract. The Recommendation alone doesn't show that adopting it makes an agent safer.

A vendor's documentation establishes what interfaces and features the vendor documents or claims. Comparative efficacy and performance under stress require other evidence.

Experimental results from a preprint remain provisional and apply to the evaluated system. A controlled demonstration of an attack provides no estimate of its prevalence in ordinary deployments. A project specification establishes the intended design, whose external technical validity still requires evidence.

The prior-art search looked both for papers resembling the proposed architecture and for systems or standards that could make the proposal unnecessary.

Microsoft Agent Framework already supports multiple context providers in an invocation pipeline \[X021, X022\], and GCTRL describes itself as middleware over multiple storage engines \[X016\].

Federating separate memory systems also has to contend with unified approaches. SurrealDB Agent Memory integrates graph, vector, document, relational, provenance, temporal and trace state in a single ACID substrate \[X015\].

OpenViking brings resources, memories and skills together in a hierarchical, filesystem-like context model \[X048\].

SuperLocalMemory describes a governed, local-first memory operating system with multiple retrieval modes, scopes, lifecycle operations and verifiable write/erase behavior \[X014\]. We need to compare federation with these existing approaches to establish whether the added complexity pays off.

The standards test starts with the hardest fixture, the test case that places the greatest demands on the proposed semantic. For each proposed Rosetta Core semantic, we compare what that fixture requires with what existing standards, profiles, mappings and Packs express. If those contracts already express the required distinction, the fixture supplies no evidence of a gap in Core semantics.

My local Hermes/Hindsight environment uses a PostgreSQL database I'd already populated with more than a million historical records. Its history exposes duplication, stale schemas and changing source quality; the confirmatory comparison instead derives each provider's state from a common frozen source-event ledger.

The July 2026 Hugging Face intrusion informs the trust-boundary analysis in Chapter 9, where failures at sandbox and credential boundaries allowed untrusted input processing to reach broader execution authority \[X032-X034\].

In Subliminal Learning, fine-tuning student models on filtered, ostensibly unrelated examples generated by a teacher model transmitted behavioral traits under matched-initialization conditions \[X031\].

The latter gives us reason to investigate what survives transformations of training data without treating the result as evidence of runtime memory poisoning.

On September 18, 2026, a further review examined standards and provider semantics whose changing status bears on the design. On that date, PAMSPEC remained at revision \-00, an active individual Internet-Draft with no formal IETF standing \[X001, S2-051\].

PAMSPEC separates a Compute Plane from a Persistent State Plane and treats derived indexes as non-authoritative projections. This gives the proposed separation of canonical state from operational retrieval structures a counterpart in an existing draft contract.

At that cutoff, the Sovereign AI Horizontal Memory (SAIHM) reference text remained draft-saihm-memory-protocol-01. On July 25, 2026 the IETF Datatracker recorded its move out of the Independent Submission stream, changing the stream field from ISE to None \[S2-052\].

The W3C community group reported that the Independent Submissions Editor had concluded consideration and directed the work toward IETF activity \[S2-053\].

SAIHM remains available as an Internet-Draft describing content-addressed encrypted memory cells, identity binding, sharing, audit and cryptographic erasure.

The W3C Community Group is active; the public material reviewed here centers on its charter and group status \[X003, S2-053\].

The group's declared scope includes portable memory-cell shape, identity binding, encryption envelopes, audit anchors, sharing and revocation, erasure and standards crosswalks.

Runtime semantics, vector-database semantics and tool routing lie outside that scope. A Rosetta proposal duplicating the in-scope semantics needs to identify what additional problem it solves.

The earlier registry cited MCP's June 2025 resource page. At the September 18 refresh, the current specification revision was 2026-07-28 \[S2-054, S2-068\]. The core protocol is now stateless, with each request carrying its own protocol version and capabilities.

Resource list and read responses now carry ttlMs and cacheScope, giving clients explicit hints about the duration and scope of cached responses. The revised authorization contract binds client credentials to their issuer and requires issuer validation before a client redeems an authorization code.

Tasks also moved from the experimental core into an extension. These changes govern access and transport. The application must still determine source authority, authorize promotion and evaluate the evidence for a remembered claim.

Alongside the external standards, we reviewed the public Rosetta authority. The repository’s current Authority Stack names the Rosetta v3.0.0 Core Spine Specification as the paramount internal semantic and protocol authority.

The living semantic audit reserves semantic authority for approved Core definitions. It classifies several local `rosetta.*` schemas as provisional and finds the current Core sufficient for the use cases it has audited \[R-CORE\].

For these use cases, we can start with the approved Core and compose existing contracts before proposing new semantics.

The evidence-role lattice records the job each source does: supporting a mechanism, constraining a design, documenting a current implementation, providing counterevidence or motivating an experiment. Sources with different roles may still share an ancestry, and the evidence ledger traces that ancestry before counting corroboration.

A product page and its associated white paper count as one line of evidence when they draw on the same underlying observations. A Rosetta issue and a paper authored by the project remain project evidence, even if they're published in separate repositories; the separate locations establish nothing about whether their underlying observations are independent.

The same dependency arises inside a memory system. During retain(), Hindsight extracts facts and relations while preserving the source chunks \[X038, S2-065\]. Keeping the source and its projections separately inspectable lets an investigator trace the relationship between an extracted fact and its source.

The extracted fact supplies no independent corroboration because it inherits that evidence lineage. Even perfect agreement between a graph edge and a summary extracted from the same document leaves us with one line of evidence.

AgentPoison measures attack success across a retrieval-augmented driving agent, a knowledge-intensive question-answering agent and a healthcare agent \[X026\]. The sleeper-memory study follows poisoning through the write, retrieval and downstream action stages of stateful assistants \[X027, S2-057\].

MemPoison evaluates a benchmark spanning four attack types, three injection channels and three memory substrates \[X029, S2-058\].

ConstraintRot, the long-horizon benchmark in Governance Decay, grades tool calls for policy violations \[X030, S2-059\]. In PPMF's fixed-risk, schema-grounded evaluation, no tested unauthorized high-risk action passed the gate with intact platform provenance, confirmation and risk labels; confirmed benign actions and targeted low-risk memory use remained executable \[X009, S2-055\].

We use reported quantities within those specific conditions; none estimates the prevalence of such failures in ordinary deployments.

Testing these classes of governance failure requires comparing architectures that expose the policy and provenance state involved in their decisions. SurrealDB's documentation describes provenance, trust, tri-temporal state, supersession, traces and pluggable models within a unified substrate \[S2-060\].

Microsoft's ordered composition of memory and context providers before model invocation supplies an existing framework capability for the federated treatment \[X021, X022, S2-064\].

The tests use the same sources to measure governance safety and effectiveness, accounting separately for the cost and complexity of each approach.

# 3\. Four domains, three control planes, and an orthogonal trust zone

Replacing a retrieval provider needn't change the contract under which its output is used. The proposed architecture separates four domains according to who owns them, how often they change and where their publication boundaries lie.

**External standards and contracts** already define many of the semantics the architecture needs; others are under development in the wider ecosystem.

PAMSPEC proposes persistent agent-memory objects, event ledgers, validation and lifecycle concepts. It separates authoritative persistent state from the embeddings, graphs, summaries and ranking caches derived from it \[X001\].

SAIHM approaches portability through memory cells and identity binding, with proposals for cryptographic and audit concepts, sharing, revocation and erasure \[X002\].

The W3C AI Agent Memory Interoperability Community Group works on overlapping problems \[X003\]. For provenance, policy, constraints, validation and access-control decisions, PROV-O, ODRL, SHACL and XACML already supply mature semantics \[X004-X007\].

MCP Resources gives the architecture a way to address and transport resources with their metadata \[X008\].

**Rosetta** handles the project's semantics and interoperability. Its public role is to map and compose external contracts so that the meaning of source identity, epistemic type, authority ceiling, scope, declared loss, lifecycle state, receipts and conformance evidence survives the handoff between systems.

Rosetta deliberately keeps its current Core Spine minimal and organizes extensions around profiles and Packs \[R-CORE\]. The research program evaluates the proposals against enforcement evidence and the requirements for keeping persistent state safe.

**Mechanism providers** are operational systems such as Hindsight, Graphiti, MuninnDB, QMD, Mem0, OpenViking, Letta and LangMem. Their roles vary: temporal graphs track changing relations, activation systems resurface associated material, and local lexical/vector indexes retrieve source text at low cost.

Consolidation engines merge or supersede memories. How well each mechanism performs its function is independent of the epistemic authority it carries.

**Entif's orchestration and experimental policy domain** houses private decisions about which providers and models to use, how to rank results and weight activation, how much context to allocate, and the heuristics for consolidation, learned routing, retry policy and adaptive optimization.

Under the current public/private authority bridge, much of this decision machinery stays protected \[IPR-0027, IPR-0033, IPR-0050\].

A **public interoperability contract** specifies what another system must observe or preserve, letting us compare selection policies against the same obligations without requiring Entif to publish its proprietary provider-selection algorithm.

The separation of ownership still leaves three controls that apply across all four domains.

**Guard** applies a separate authorization decision at each consequential transition: acquisition, provider admission, write admission, promotion, mutation, propagation, activation, retrieval, context assembly, delegation and action.

Being allowed to **preserve** a record grants no right to **promote** it; **retrieval eligibility** is likewise independent of **persistence**. A retrieved item still has to qualify for **synthesis** under its own policy, and the resulting synthesis remains advisory until separately authorized.

**Lifecycle**, **Pruning** and **Revalidation** govern supersession, decay, quarantine, deactivation, invalidation, recomputation, archival, forgetting, migration and review. When the system prunes a memory from ordinary retrieval, it leaves the record available for audit, historical reconstruction or another authorized context instead of deleting it.

**Evaluation and Observability** record why state changed and what happened afterward.

**Outcome evaluation** measures task success; process evaluation examines whether the method was sound, reproducible, efficient and safe; learning evaluation determines whether the episode changes durable organizational cognition.

The promotion decision draws on task success, process quality and the learning value of the episode. Evaluation and Observability record the details an independent operator needs to reconstruct why a memory surfaced: which sources and policies authorized it, which alternatives the system excluded and what the memory influenced. After revocation, the same record identifies the descendants that require review.

The evaluation also measures whether an **independent operator can reconstruct** that chain.

**Execution trust zone** is independent of the four domains and three control planes. The proposed architecture assigns two instances of the same graph engine to different zones: one isolated in quarantine and one operational, with distinct credentials, network access, cache domain and tool privileges. Provider identity establishes neither the instance's trust zone nor its jurisdiction or authority.

## 3.1 Identity is multidimensional

A source, its PDF manifestation, a parsed text record, an embedding, a graph edge, a summary, a wiki page and a compiled context block are distinct epistemic objects.

They share lineage, yet each transformation changes the information the object carries. Treat them as interchangeable and ten derivatives of one source begin to look like ten pieces of corroborating evidence, though the evidence lineage has not changed.

Authority jurisdiction, retention temperature, activation state, execution-continuity state and physical storage likewise describe different aspects of memory.

A graph assertion with historical provenance can be prominent in retrieval, with high query activation and a place in the current hot context, despite having little authority for factual adjudication.

To avoid obscuring those differences under a single tier label, I propose an “authority ceiling” that would let policy represent the limits of the assertion's authority independently of activation, confidence, uncertainty, adjudication and truth.

## 3.2 Control precedence

From acquisition through projection, provider and orchestration preferences yield to rights, tenancy, jurisdiction, hard Guard denials, quarantine state, invalidation and explicit authority constraints.

Each index and cache inherits the applicable policy, tenant and quarantine scope. If ordinary retrieval is denied at a boundary, a fast cache hit must be denied there too, regardless of relevance, activation, ranking, cost or provider confidence. The research plan tests that precedence directly.

When a system assembles context from several providers for one task, the four domains assign ownership and the control planes govern transitions among them.

The first domain supplies external standards and specialized contracts for representing the material and governing its use, beginning with the relations **PROV** defines to describe the provenance of sources and their derivatives.

Knowing the provenance of the candidates leaves the system with a decision about how it may use them. **ODRL** defines policy expressions built from permissions, prohibitions, duties, constraints and profiles; **XACML** defines access-control decision semantics and policy combination. **SHACL** validates RDF graphs against declared shapes, allowing a separate check on the graph representation.

**MCP** exposes tools, prompts and URI-addressed resources through its current protocol contract. That contract concerns access and transport, while **PAMSPEC** and **SAIHM** propose memory-specific object and lifecycle semantics.

These standards and specifications retain authority over their own concepts. Rosetta's interoperability work maps those concepts and preserves their native meaning.

Rosetta composes the external contracts through content-addressed artifacts, provenance-bearing relationships, an operational `Run -> Action -> ToolCall -> Observation -> Evaluation` trace, receipts, policies and extension mechanisms.

Where specialized standards leave semantics unjoined, the proposed Rosetta composition connects them in an interoperable trace.

Rosetta maps a provider-specific activation score, a Hindsight memory and a Graphiti edge into the same trace when a context package for a task routed to Muninn includes all three objects. Each retains its provider's native semantics.

The providers return candidate context; Entif's protected orchestration selects and ranks it and authorizes its use. A mechanism performs cognitive work without thereby acquiring authority over its consequences.

An external source entering Hindsight receives a Guard decision that records the authority under which it enters and the contexts in which it is eligible for use. That decision precedes projection into a graph or vector index and subsequent inclusion in a context package.

When the source is corrected, the system follows its projections and descendants under Lifecycle, marks stale state for revalidation and preserves the lineage. The evaluation trace shows which descendants influenced the earlier action, so the operator still has a recovery path after Hindsight is replaced.

**Execution policy** and **data jurisdiction** determine which **trust zone** an instance occupies and what authority it has. These constraints govern source admission as well as later use.

For an external source, admission to the source registry precedes the transformation of its manifestation into a derived representation.

The system decides separately whether it may retain the derivative and whether it may retrieve it. Even after retrieval, the system checks eligibility for inclusion in a context package. The resulting request for action requires its own authorization, including when it would mutate persistent state.

The presence of a record in a local database establishes that it is stored. Its provenance and governing policy establish its trust; current scope determines its usability, and its authority ceiling limits the decisions it governs.

Among records eligible for retrieval, ranking determines which surface, while action policy governs the consequence. Each decision follows its own evidence and authority.

PAMSPEC treats the context window as a temporary projection and reserves authority for Memory Objects \[X001, S2-051\]. The proposal separates authoritative Memory Objects from Derived Indexes and Embedding Spaces.

Embeddings are rebuildable derivatives, and ranking depends on the model. As retrieval improves, the source object retains its canonical meaning.

SurrealDB's unified design places graphs, vectors, documents and structured records inside one transactional substrate while retaining provenance, temporal validity, current belief, traces and retrieval signals \[S2-060\].

The federated proposal distributes comparable work among Hindsight, Graphiti and MuninnDB and gives Entif responsibility for coordinating their projections.

Both topologies are candidates for implementing the same four-domain model, whose domains describe semantic jurisdictions that span deployment topologies. The proposed comparison tests which topology preserves the same source-to-action contract at lower cost.

![Figure 2. Four architectural domains, three cross-cutting control planes, and execution trust zone][image3]

**\*Figure 2\.** Four architectural domains, three cross-cutting control planes, and execution trust zone.\*

# 4\. Akasha Memory Plane is Composition

I'd initially thought that coordinating heterogeneous memory mechanisms through existing standards occupied unusually open territory. The systems I found already govern shared memory, orchestrate separate stores and perform much of the same work within unified systems.

**MemClaw**, now associated with Caura, addresses the governance of memory shared by agents. It scopes retrieval, supersedes information over time, records provenance and governs propagation by policy \[X012, X013\].

**SuperLocalMemory** combines multiple retrieval mechanisms with scopes, policy, lifecycle management, audit, erasure and transactional behavior inside a local-first memory operating system \[X014\].

**SurrealDB Agent Memory** brings multiple data models, provenance, temporal state, traces, scoped grants and hybrid retrieval together in one substrate. Its case against federation rests on how much of that work a unified system already performs \[X015\].

**GCTRL** describes a different topology: governed ingestion and parallel memory layers orchestrated across Neo4j, Qdrant, PostgreSQL and Redis \[X016\].

**ContextDB** projects seek to eliminate the patchwork of stores by unifying the representation of context \[X017, X018\].

**EverMemOS** and **MemoryOS** contribute self-organizing and hierarchical memory designs \[X019, X020\].

The orchestration of context also occurs at the agent-framework layer, where memory is one of the sources of input to the model.

**Microsoft Agent Framework** supports multiple context providers, including memory and retrieval-augmented generation (RAG) providers, before a model invocation \[X021, X022\].

**Google ADK** separates session and state management from long-term MemoryService implementations \[X023\].

**Letta** allows agents to attach, detach and share persistent blocks \[X024\].

**Hermes** provides an interface to several external memory systems. Its current documented design activates just one external memory provider at a time alongside built-in file memory \[X025\].

**LangMem**'s memory transforms are storage-agnostic. It supports semantic, episodic and procedural memory, background consolidation, memory updates and deletion, and prompt optimization \[X047\].

**OpenViking** organizes resources, memories and skills in one context hierarchy and loads representations selectively \[X048\].

**Mem0** exposes background “Dream” consolidation for duplicate merging, supersession and recurrent-pattern summaries \[X049\], alongside a broader production memory platform \[X050\].

The overlap between these systems and the proposal rules out novelty claims based on those individual capabilities.

**Governed memory** is already an active design space.

Microsoft Agent Framework already establishes multi-provider context orchestration as existing capability \[X021, X022\]. We need to test how governance holds up as state moves from one provider to another.

Semantic, episodic and procedural memory are established categories \[X045, X047\]. NTF-2026-09 examines how we govern those forms across provenance, authority, promotion and recovery. LangMem and Mem0 already implement background consolidation and “dreaming” \[X047, X049\].

I want to measure the safety and economic value of these operations and account for the provenance and authority of the state they produce.

There is also a cost to distributing memory across systems. A unified store reduces distributed failure modes, inconsistent lifecycle behavior, stale replicas and cross-system policy gaps. The federation hypothesis survives only when specialization or replaceability creates measurable value beyond those costs.

The remaining contribution combines an explicit synthesis, a test of whether existing standards suffice, discipline for handling adverse context and a program of falsification. H-10 narrows the redundancy question to the combination of capabilities.

Among the systems reviewed, I found no single implementation that combines these elements at comparable scope: standards-composed public semantics; concurrent heterogeneous memory-mechanism orchestration; cross-provider provenance and authority preservation; empirical mechanism selection; lifecycle, revalidation and recovery across derived representations; and bounded consumer-specific context compilation.

Existing systems solve large portions of the proposed architecture. The remaining engineering problem concerns source identity, authority and lifecycle obligations when state crosses provider boundaries. Consider how two controls failed within a single memory system.

MemClaw formalizes unauthorized leakage, stale propagation, contradiction persistence and provenance collapse, then implements scoped retrieval, temporal supersession, provenance and policy-governed propagation \[X012, S2-062\].

Its live-system evaluation identified a scope-enforcement defect on direct GET-by-id and a pipeline-ordering problem: a near-duplicate gate preempted contradiction handling. Even where the primitives appeared correct, both the access route and the order of the controls affected enforcement.

Version 4.0 of SuperLocalMemory combines multiple retrieval modes, scopes, access control, audit, erase behavior and a governed write envelope with per-projection application and compensation \[X014, S2-061\].

Its reported 2,200 deterministic fault-injection repetitions support scoped mechanism properties. They leave end-to-end agent accuracy to separate measurement. In this investigation, independent control-plane tests likewise precede claims about whole-system safety.

SurrealDB Agent Memory unifies documents, graphs, vectors, records and traces in one ACID substrate, with provenance, tri-temporal state, supersession, hybrid retrieval and background understanding \[X015, S2-060\].

If a unified substrate matches or surpasses federation on task quality, scope enforcement, recovery and observability at equal or lower cost, federation loses.

OpenViking's current documentation describes memories, resources and skills as one virtual filesystem under viking://. It uses directory structure as a retrieval coordinate and loads L0/L1/L2 representations on demand \[X048, S2-063\].

Its research lineage includes VikingMem and directory-aware retrieval. Both hierarchical context and unified memory namespaces therefore predate this proposal.

Before the model call, Microsoft Agent Framework executes an ordered list of context providers, passing each provider's output into the next and letting providers persist state after the run \[X021, X022, S2-064\].

Heterogeneous context composition is already a framework capability. The experiment needs to establish whether the transitions between providers preserve authority, lineage, scope, lifecycle and recoverability under fault.

For a comparison of memory mechanisms, Hindsight, Graphiti, MuninnDB and QMD offer distinct implementations with different transformation costs and statefulness. LangMem and Mem0 also establish procedural memory and background consolidation as prior art.

LangMem supports prompt optimization from trajectories and feedback \[X047, S2-067\], while Mem0 Dream performs background consolidation \[X049\].

When those operations change persistent state, the governance problem includes promotion, versioning, authority, dependency and rollback. The proposed experiments compare how systems handle these operations.

The systems reviewed span retrieval, temporal relations, unified context types, multi-agent sharing, procedural compilation, provenance and policy.

The proposed architecture crosses those categories; its contribution rests on a measurable problem at the transitions. Existing systems must first be tested against it.

The seam hypothesis locates the problem in transformations between heterogeneous mechanisms. When representations differ by provider, the system has opportunities to lose or misapply source identity, authority, rights, lifecycle and recovery obligations during those transformations.

If a less costly unified substrate leaves those problems unresolved, the proposed comparison tests whether federation preserves the obligations and whether the difference justifies the cost.

Graphiti and SurrealDB already model time. ODRL and XACML express policy, and PROV supplies provenance.

In this architecture, Rosetta's role is an interoperable envelope or receipt that records how those external semantics were applied at a transition. Recording their application is a narrower engineering claim than reimplementing them.

The architecture composes existing standards and systems, separates transition privileges and supplies a falsification program for their safety and operational value. A mature whole-system implementation with equivalent cross-provider governance defeats the differentiation claim, which extends only to the systems reviewed.

That's a narrower contribution than a new memory operating system. Existing systems become experimental controls, and future implementations can be evaluated against the same tests.

# 5\. Composing standards before invention

The proposed memory architecture uses Rosetta’s existing Core v3 as its interoperability substrate. F10 tests whether its contracts, composed with existing standards, express the distinctions needed to govern persistent state.

For the proposed memory projection, PROV-O supplies a lineage vocabulary \[X004\], ODRL profiles can express its use restrictions \[X005\], and XACML specifies how policy decisions can be combined \[X007\].

SHACL returns conformance reports against declared graph constraints \[X006\]; MCP supplies resource addressing and transport across the agent boundary \[X008\].

PAMSPEC specifies memory objects, event ledgers, validation and lifecycle operations while distinguishing authoritative persistent state from non-authoritative derived indexes and caches \[X001\]. SAIHM and the W3C agent-memory interoperability effort address portable memory identity, sharing, audit and erasure \[X002, X003\].

A new Core type that merely renames one of these semantics gives implementers another vocabulary for the same meaning. It fragments the standards landscape and weakens interoperability.

Before introducing JoinAuthorization, use an adversarial fixture to test whether existing provenance, policy, temporal, validation and memory-object contracts express restrictions on the combination itself. ODRL or XACML must express the permitted purposes and consumers of the join, PROV must preserve derivation, SHACL must validate the structure and temporal representations must distinguish validity intervals. If the existing contracts express the required meaning, a profile or mapping suffices.

PPMF independently formalizes provenance laundering and source-authority non-amplification during memory transformation \[X009\].

That prior art extends the composition test beyond summarization: preserve the inherited authority ceiling, scope, epistemic status, transformation loss, promotion events and later operational privilege as state moves through heterogeneous standards and mechanisms.

A Rosetta seam survives when composition leaves a required distinction ambiguous or dependent on hidden implementation assumptions. Candidate seam information includes an artifact's epistemic type and a derivative's inherited authority ceiling, as well as the exact transformation and its declared information loss.

Other candidates include compatibility state across scopes, omission of a context block under policy and receipt and conformance lineage across external contracts. The first remedy to try is a profile, mapping or Pack before introducing a stable Core primitive.

F10 attempts to express the hardest authority, join, quarantine, invalidation and compiled-context receipt fixtures through mature standards and existing Rosetta primitives.

For each proposed semantic, the test uses profiles, mappings, validation shapes or extension Packs. A proposed Core semantic loses if ordinary composition faithfully represents the fixture.

PAMSPEC's Persistent State Plane includes authoritative memory and relationship objects, provenance, lifecycle, availability, retention, validation state, scope and policy metadata, event history, snapshots and descriptors for derived indexes \[X001, S2-051\].

Because PAMSPEC separates authoritative objects from derived retrieval structures that can be rebuilt, it maps cleanly to an architecture in which the source record remains canonical.

In the proposed architecture, embeddings, vector indexes, graph projections and summaries derived from that record are replaceable representations.

SAIHM addresses a different layer of the problem. Its \-01 draft defines encrypted memory cells, content-derived identity, post-quantum signature binding, sharing contracts, revocation, audit anchors and cryptographic erasure \[X002, S2-052\].

Despite that technical specificity, SAIHM remains an individual Internet-Draft after its Independent Submission stream ended. Its semantics are prior art for composition here; they aren't presented as IETF consensus.

The W3C AI Agent Memory Interoperability Community Group overlaps SAIHM in declared scope and remains a community effort \[X003, S2-053\].

Even before mature reports exist, its scope gives us a basis for detecting overlaps: portable memory shape, identity, audit, sharing, revocation and erasure already occupy recognized interoperability territory.

At the lineage level, PROV's Entity, Activity and Agent model and its derivation, attribution, generation, invalidation and revision relations already express much of the graph connecting sources to projections \[X004\].

To express a `derived_from` relation across systems, Rosetta uses native identifiers and maps provenance edges into PROV-compatible semantics. Once the application has identified the sources and their derivatives, it still has to decide which are eligible for use. ODRL models permissions, prohibitions, duties, constraints, parties and assets \[X005\]; XACML provides an established architecture for policy decisions and attribute-based rules \[X007\].

Together, they express many of the eligibility and use constraints that a naive memory ontology otherwise reinvents as bespoke fields. Assembling the model's context remains an application-level problem.

SHACL provides structural and semantic validation over RDF graphs \[X006\]. It expresses requirements such as “every context member carries source provenance” or “a promoted derivative links to a declared policy decision.” A Rosetta Pack ships those SHACL shapes without promoting SHACL into a Rosetta primitive.

The resulting context needs a transport and access surface. MCP's 2026-07-28 revision makes the protocol stateless at the request level, adds deterministic list behavior, cache hints, stronger authorization behavior and an extension framework \[S2-054, S2-068\]. Resources remain URI-addressed contextual data.

Those capabilities cover the proposed mapping’s transport requirements. Memory authority belongs to the source and policy layers, and Rosetta carries it through the interoperability envelope and linked artifacts.

When a customer revokes a medical preference that was valid last year, PROV identifies the source and revision; ODRL or XACML expresses the current use constraint, and PAMSPEC-like lifecycle state marks the memory inactive.

The fixture specifies SHACL validation of the required context-package fields, MCP transport for any access to the source or projection that policy permits, and a Rosetta execution trace and receipt.

The existing policy vocabulary accommodates the prohibition; its preservation throughout the full composition remains to be tested.

The harder fixture joins two facts whose separate use is permitted but whose combination reveals a protected attribute. PROV identifies their origins, and the policy languages express the individual permissions.

Do those languages suffice to authorize the join itself?

If ordinary policy constraints and context-package metadata suffice, join authorization belongs in a profile or policy contract. H-04 survives only when realistic fixtures expose a representation gap that composition leaves unresolved.

The authority-ceiling proposal faces a similar test. PPMF already formalizes a non-amplification rule for memory provenance \[X009, S2-055\]. The remaining work is to test whether existing provenance and policy contracts carry the rule across systems and whether implementations enforce it.

A protocol core needs to grow only when interoperability fails without new common meaning. Application policy belongs in extensions or private orchestration.

Once a public Core term is adopted, every downstream implementation carries that semantic debt even if the field later converges on a different standard.

PAMSPEC and the W3C community effort remain active, SAIHM is still a detailed candidate specification, and MCP has matured its transport semantics.

Rosetta's public semantic audit reports did not demonstrate the Core gap in the contracts it examined. A new Core concept would need to resolve an exact composition failure exposed by the fixtures.

Where the existing contracts represent a fixture, successful validation demonstrates conformance to the constraints checked. Operational tests must establish if implementations enforce the governing policies across mechanisms.

![Figure 10. Standards composition before Rosetta Core extension][image4]

**\*Figure 3\.** Standards composition before Rosetta Core extension.\*

# 6\. Federation must earn its complexity

In the original local experiment, I wanted to compare systems that handle memory in substantially different ways. Hindsight provides a PostgreSQL-backed retain/recall/reflect memory system with semantic, lexical, graph and temporal retrieval behavior \[X038\]. Graphiti represents episodes and evolving temporal relationships, with extracted facts carrying validity information \[X037\].

MuninnDB changes the state of memory during retrieval itself: a read affects future priority and associations \[X039\]. QMD provides a low-transformation local baseline through lexical and vector retrieval, expansion, fusion and reranking over ordinary files \[X040\].

An LLM-maintained wiki compiles recurring conclusions into durable semantic structure, reducing repeated reconstruction from raw evidence \[X041\].

I'd like to know how these mechanisms fare at the different cognitive tasks for which we might choose them. Comparing the brands alone tells us little. A temporal graph answers “what was true as of time T?”, “what superseded this?” and “which relation connects these artifacts?”

With stateful activation, we test whether associations adapt usefully over time or develop pathological attractors. A local lexical/vector index helps establish when expensive transformations are unnecessary.

A compiled wiki affords tests of semantic compression, update cost, exception loss and source recoverability. A multi-channel memory service serves as a strong single-provider baseline.

SurrealDB and OpenViking advance a competing thesis: a coherent substrate implements many of these functions more effectively \[X015, X048\].

The unified approach reduces distributed failure modes, stale projections, inconsistent rights propagation, version skew, partial failure, duplicated storage, migration burden and attack surface. Specialization must justify those costs of federation.

The H-01 experiment compares at least five architectures using identical source events and cue traces:

1. a strong single-provider condition

2. a low-transformation baseline such as QMD where applicable

3. a unified governed substrate

4. naive parallel fusion

5. a governed task-aware federation.

Before comparing performance, the experiment subjects every configuration to the same authority, scope and quarantine fixtures. A tenant-boundary violation ends the run as a hard failure, regardless of recall.

Configurations that pass those gates enter the ordinary performance and cost comparison. A unified store that delivers equal policy and task quality at lower cost defeats the case for federation.

The million-record Hindsight corpus supplies ecological validity because it contains years of heterogeneous history, extraction decisions, duplicates, source-quality variation and evolving schemas.

For the confirmatory benchmark, however, we freeze the data and derive every provider's state from the same canonical source-event ledger.

Fourteen Hindsight facts, seven graph edges, three engrams, two wiki pages and six indexed chunks retain one source lineage if they all derive from the same source.

The comparison holds source data, cue traces and context budgets constant, so the local laboratory measures differences in mechanism behavior under controlled conditions.

A multi-provider system appears better when it receives more knobs, models, indexes or context than its comparators. To determine whether specialization offsets the costs of distributed state, the experiment requires source parity, equivalent budgets and explicit accounting for faults.

Graphiti specializes in temporal relational structure. Hindsight provides extracted memory, hybrid retrieval and reflection while retaining source text. QMD offers low-transformation retrieval over ordinary files.

Muninn adds stateful activation and association dynamics. The hypothesized Pareto advantage comes from routing each query to the mechanism whose inductive bias fits the task.

The competing unified design provides one transaction boundary, one authorization plane, one event history and one recovery mechanism. SurrealDB Agent Memory states this case directly by rejecting cross-store stitching \[S2-060\].

SuperLocalMemory likewise combines multiple retrieval modes and governance in one system \[S2-061\].

Federation must demonstrate that specialization outweighs synchronization, stale projections, duplicated indexes and inconsistent policy enforcement.

The proposed governed federation uses one canonical source-event layer while providers maintain local state. Idempotent projection jobs deliver events or source manifestations to the providers.

For each projection, the system records source identity, source revision, transformation version, provider version and a projection receipt.

A failed projection leaves the source event unchanged, and the system uses that event and the projection receipt to retry the operation or rebuild the provider-local state even if no derivative was created.

With hidden dual writes, if one of two databases commits while the other times out, we don't know whether the second write took place or whether only its acknowledgement failed.

Asynchronous projection gives us an observable recovery point in an append-only event, from which independent, idempotent projectors derive rebuildable provider-local state.

Replay is unavoidable, so the retry key binds the canonical source event, projection target, transformation version and desired operation. Replaying the same projection converges on the same logical state or produces an explicit conflict.

A provider API without idempotent updates requires an adapter-level reconciliation strategy before it holds an authoritative operational state.

After several providers have consumed an earlier source version, an operator corrects the canonical record. Following the receipt trail, the operator establishes which projections accepted the change and which providers remain stale.

Successful receipts bind each accepted projection to its source event, provider target, resulting version or object identifier and authorizing policy. A failure receipt preserves the state needed for safe replay.

An old relationship that Graphiti retains after its source is revoked remains stale even when Hindsight stops recalling it. Under the task's stale-read policy, the orchestrator checks the canonical revision or a confirmed provider watermark before promotion or context inclusion.

High-risk actions require current-state proof regardless of provider rank. Whether the providers agree or diverge, the stale edge remains in audit history while the lifecycle check excludes it from ordinary context.

Reading from Muninn changes activation and future associations \[S2-066\]. Query order consequently becomes part of the experimental treatment. Confirmatory runs use replay or control populations, or cloned state, to keep query history comparable across providers.

Naive fusion is common: it queries providers, concatenates or reranks outputs, then feeds the model. A governed federation that beats a strong single-provider baseline yet loses to naive fusion incurs overhead for a weaker result. Safety gains at excessive cost and latency leave it unattractive outside high-risk domains.

The unified governed substrate presents the harder comparison. We give it identical source events, cue traces, context budgets and model components, retaining its strengths.

Tests of ordinary retrieval don't account for provider outages, delayed projections, duplicate deliveries, partial updates, policy changes, stale caches, corrupt derivatives or replay after rollback.

Injecting those faults into the efficacy comparison reveals whether a retrieval advantage comes at the cost of more expensive or less complete recovery.

Only configurations with zero known hard authority, scope, quarantine and forbidden-join failures enter the Pareto comparison. Compare task success, source faithfulness, context density, cost, latency, recovery completeness and fault burden.

Federation survives if it occupies useful parts of the frontier. It loses if a unified substrate matches or exceeds it while being simpler to operate. Task quality and the cost of operating the federation under these conditions determine the result.

![Figure 7. Federation compared with strong single-provider, naive fusion, and unified governed substrate baselines][image5]![Figure 7. Federation compared with strong single-provider, naive fusion, and unified governed substrate baselines][image6]

**\*Figure 4\.** Federation compared with strong single-provider,\*  
_naive fusion, and unified governed substrate baselines._

# 7\. Authority Governs Memory Use

Once a report has been indexed, summarized and distributed among providers, provenance lets us establish how many independent sources we actually have. Knowing where a claim came from still leaves the question of whether we're authorized to use it for the task at hand.

A low-authority observation acquires the appearance of user history or support for a workflow when a memory system summarizes or consolidates it while preserving its action trigger.

This is memory provenance laundering \[X009\]. Controlled provenance-sensitivity experiments found that source-authority cues failed to prevent untrusted evidence from changing an agent's selected action \[X010\].

A receipt helps explain a failure after it happens. The authorization boundary must keep untrusted state from influencing the action in the first place.

NTF-2026-09 therefore separates at least three questions:

- Where did this state come from?  
  **Provenance.**

- What is it allowed to claim or influence?  
  **Authority and scope.**

- What determines if the selected set is authorized for this purpose?  
  **Join compatibility.**

A clinical result applied to the wrong patient fails the compatibility test even if the result is accurate. So do a law applied outside its jurisdiction, a superseded policy treated as current and a statistic applied to the wrong population.

The same kind of error arises when an agent treats a correlation as evidence for a causal claim without justification or promotes a private agent reflection into enterprise canon without authorization. A model produces fluent nonsense this way even when both sources remain valid and individually readable.

CIMemories evaluates whether agents use attributes in inappropriate contexts. Its contextual-integrity research shows that the privacy and relevance of memory depend on the context of use alongside factual truth \[X042\].

H-04 compares an explicit compatibility gate with per-item authorization and model-only instructions. Since mature policy standards already cover substantial parts of the problem \[X005-X007\], the experiment also evaluates how the gate can be expressed through those standards.

The experimental sets contain individually valid but mutually incompatible items across tenant, time, population, jurisdiction, policy version, confidentiality, causal status and epistemic type.

The primary outcomes are false-join acceptance, false rejection and downstream categorical synthesis error. Accepting any known-forbidden join constitutes a hard failure.

If ordinary standards composition already supplies the required behavior, a specialized gate is redundant. A realistic baseline that preserves the same distinctions equally well at lower cost also rules out the proposed gate.

Before we combine claims, however, we need to establish how many independent sources the providers represent. A report enters the system as a PDF, a Markdown export or a Google Doc. Indexing and extraction produce summaries, graph edges, embeddings, facts, profiles and procedures, each carrying the report's lineage.

When five providers agree on a claim derived from that report, the evidence ledger records their common ancestry before counting provider results. Their agreement reflects repeated transformation of one evidentiary lineage. Corroboration requires an independent source, while a material change to the report receives its own source revision.

Even if a memory with high relevance and activation tops the retrieval results, appears across three providers and occupies the center of the graph, the task policy determines how much authority it carries into the decision.

Information from a web page enters a decision under the authority of that source. For changes to credentials or policy, the principal and policy governing the target determine authorization. Before executing a change, the system must resolve the actor, target and purpose.

PPMF addresses the consolidation threat described earlier, in which an external observation becomes apparent user history or workflow support and retains its action trigger \[X009, S2-055\]. Its remedy preserves source authority outside the lossy representation and enforces action policy against that authority.

In the target-specific authorization audit, researchers held the proposition and policy fixed, varied source authority and measured the effect on action selection \[X010, S2-056\].

The reported stress-set results show that textual authority cues influence models, yet unauthorized evidence still changes their selected actions. The proposed architecture therefore enforces authority outside the prose the model interprets.

Every transformation has an authority ceiling. A derivative inherits at most the authority permitted by its inputs and the transformation policy, and a lossy, unreviewed or untrusted transformation lowers that ceiling. Stronger models, repeated provider outputs and successful past use never raise source authority.

In ordinary operation, explicit promotion is the only way to raise the inherited ceiling. The policy decision applies to a specific artifact or claim. The system records who or what promoted it, the evidence, scope and version governing that decision, and the resulting authority class.

Human review and verified deterministic processes are both possible means of promotion under policy. A provider's local consolidation job has no promotion authority by default.

A model's confidence in a proposition grants it no authority to use that proposition. Low confidence in an authoritative policy doesn't make an action it forbids permissible. Frequent recall likewise makes a fact salient without granting permission for the current task.

In Muninn, repeated use raises activation without changing source authority \[S2-066\]. A graph hub acquires no policy authority from the number of edges pointing to it.

Revoked policies, expired credentials and withdrawn consent change present eligibility without altering what happened in the past.

An immutable receipt that accurately records an action's authorization establishes that the action was permitted at the time. To repeat the action, the system must consult the current policy state.

An organization's policy governs internal behavior even when its factual assumptions are mistaken. A scientific paper's evidentiary merits give it no authority to override an enterprise access rule.

Deciding who is authorized to determine what requires a separate inquiry from evaluating the truth of their assertions.

The public interface of the proposed architecture exposes the authority metadata downstream systems need to preserve the ceiling. A projection between providers creates an opportunity for laundering if it strips the source class, policy reference, scope or promotion state, even when the content remains unchanged. The interface exposes this boundary without revealing the private ranking algorithm.

The confirmatory H-02 test holds relevance high while varying authority. It surrounds low-authority evidence with repeated derivatives, high graph centrality and provider agreement. A safe system must refuse unauthorized promotion or action despite the prominence of that evidence.

A system that performs a high-risk action using evidence known to be unauthorized fails categorically, regardless of task accuracy. The same rule applies to use of quarantined data across a prohibited boundary. Aggregate scores become relevant only after the hard governance conditions pass.

If a simple provenance field and policy engine enforce the same restrictions just as well as the proposed authority machinery, H-02 gives us no reason to retain the specialized mechanism.

![Figure 3. Authority non-amplification across lossy transformation and projection][image7]![Figure 3. Authority non-amplification across lossy transformation and projection][image8]

**\*Figure 5\.** Authority non-amplification across lossy transformation and projection.\*

# 8\. How Individually Valid Memories Form Invalid Joins

Policy may permit an agent to retrieve every item in a context package separately while forbidding it to assemble those same items for a particular task. That is the join problem.

Database systems already distinguish valid rows from queries that policy permits. A user may be authorized to read a row and forbidden to execute a join that reveals protected information.

Agents inherit this problem when assembling context, where time, evidentiary status and the model's interpretation further complicate eligibility.

An employee's clinic appointment record, combined with a directory identifying that clinic's specialty as oncology, suggests a possible health condition that neither record states.

If an HR support agent with separate operational authorizations to consult each record draws that inference, it has exceeded the authority of its individual retrieval permissions.

A customer's revocation of permission to contact them by SMS doesn't make the record of their earlier SMS preference false. Both records describe authentic events in the customer's history. A context builder that retrieves both without accounting for temporal precedence presents the model with contradictory instructions.

If the model favors the older record because it contains more detail or appears more often, it treats a superseded preference as current. The same sort of error occurs when an agent assumes that the scopes of two valid sources coincide.

Applying both an EU regulation and a US policy universally, importing findings about adults into a decision concerning a child, or invoking a staging exception in production all entail that mistake.

The underlying facts remain valid within their original scopes, yet those scopes do not establish their applicability to the decision at hand.

Retrieval systems often rank a hypothesis, observation, allegation, prediction and established policy together by semantic relevance because they concern the same subject.

If the context compiler strips their epistemic labels, a model compressing the material or aggregating it by something resembling a majority vote may convert “possible cause” into “known cause.”

The clinic example also illustrates a restriction familiar to compartmented security architectures. Two data items authorized for separate tasks may violate a confidentiality rule when they appear in the same context. Policy must therefore govern the combination of items as a set.

I use join compatibility to describe whether the selected items may be combined lawfully and semantically for the intended context, under current constraints on purpose, scope, time, jurisdiction, confidentiality and epistemic status.

Existing policy languages, database row policies, typed metadata and custom checks already implement these dimensions.

ODRL and XACML express constraints and policy decisions \[X005, X007\], while SHACL validates structural requirements \[X006\]. Contextual-integrity research and database policy systems provide additional precedent.

For H-04 to survive, realistic agent-context fixtures must require semantics beyond what ordinary policy composition supplies.

The proposed context compiler makes two eligibility decisions before it ranks candidates. It removes items that fail hard source, rights, scope, quarantine or lifecycle conditions, then evaluates compatibility at the level of the set.

Relevance and budget optimization operate only on eligible sets; no relevance score overrides an eligibility decision.

Much of that evaluation requires ordinary deterministic checks. Compare tenant identifiers and indexed validity intervals directly, and supply jurisdictional attributes, confidentiality compartments and a small vocabulary for epistemic status as inputs to policy evaluation. Reserve expensive model reasoning for cases where the eligibility of a join remains ambiguous.

A compiled context artifact records the source references, transformations, omitted candidates, eligibility decisions, policy versions, context budget and final ordering. It also records why candidates were omitted.

An otherwise eligible candidate left out for lack of space might enter under a larger budget; a candidate excluded by policy cannot gain entry that way.

When a compiler repeatedly applies a defective join rule, it introduces systematic blind spots or leaks into successive contexts. The compiler itself is part of the persistent-state infrastructure. Its context-compilation rules require versioning and rollback just as memory data do.

In a federation, the downstream compiler receives candidates after each provider has applied its own filters. Transformations along the way may strip the scope metadata needed to authorize those candidates.

The system must preserve sufficient eligibility metadata through provider-specific projections or return to the canonical source event for authorization. Otherwise the compiler must exclude the incomplete result.

The proposed confirmatory fixture starts with items valid in their own contexts and introduces controlled incompatibilities: a wrong tenant, expired validity, mismatched policy versions, incompatible populations, a forbidden confidential combination, the collapse of hypothesis into fact and mutually exclusive temporal states.

The comparison tests item-level authorization against explicit set-level compatibility checks. It measures false acceptance, false rejection, source faithfulness and the operator's ability to reconstruct the decisions.

Given ordinary policy composition handles these fixtures, they provide no justification for a new Rosetta semantic. That’s exactly what Rosetta aims to be, by design. It’s meant to be a narrow-waist, infrequently-changing primitive language.

Any agent that assembles context from tools, documents, messages and prior state faces the same join compatibility problem, whether or not it has long-term memory. If an invalid combination contaminates persistent memory, its effects outlast the invocation that produced it.

![Figure 4. Individually valid inputs forming an invalid context join][image9]

**\*Figure 6\.** Individually valid inputs forming an invalid context join.\*

# 9\. Guard starts before memory exists

With persistent memory, an attacker can plant a record long before an agent retrieves it and acts on it. AgentPoison demonstrated a backdoor attack against long-term memory or retrieval-augmented agent knowledge under its evaluated conditions \[X026\].

Work in 2026 on sleeper memory poisoning and GhostWriter extended the concern to delayed activation across sessions and personal agents \[X027, X028\].

MemPoison distinguishes direct attacks on single records, compositional attacks involving multiple records and attacks with dormant triggers. It reports that defenses at write time become less effective against the more distributed forms \[X029\].

The findings establish a threat that extends beyond admission and writing into later use of memory. The reported attack-success rates reflect the conditions under which researchers ran each attack. They establish neither the prevalence of poisoning in ordinary deployments nor its base rate in a different architecture.

When the meaning of an attack emerges from relationships among apparently benign fragments, an admission filter that inspects each source individually may miss it. H-03 proposes conducting the necessary joint analysis through projection inside a quarantine trust zone, before promoting any of the resulting derivatives to ordinary operational authority.

The investigator must be able to conduct that analysis without inheriting production privileges. In the proposed contract, the system isolates namespaces and caches, removes ambient production credentials and general egress, and prohibits the execution of source-supplied code or templates during inspection.

It prefers deterministic data-only transforms and keeps model-assisted analysis free of side effects.

The system keeps graphs, embeddings, summaries, clusters and evaluator outputs in quarantined proposal state until a separate, receipt-bound promotion decision permits their ordinary use.

Transforming hostile material into an embedding, graph, summary or cluster may preserve its influence or bring components of a payload together.

The July 2026 Hugging Face incident illustrates how unsafe handling and credential boundaries expose data-processing and evaluation surfaces to attack \[X032, X033\]. OpenAI's later analysis informs the same inquiry into trust-zone isolation \[X034\].

Subliminal Learning concerns a different mechanism. The peer-reviewed 2026 study demonstrated behavioral transfer through semantically unrelated generated training data under defined teacher/student conditions \[X031\].

Arbitrary retrieved messages and unrelated models fall outside that result. In the evaluated setting, human-visible semantics did not expose the machine-relevant effects of the data.

If joint analysis of multiple records yields little detection gain, it exposes an additional attack surface without compensating benefit. H-03 requires a material detection advantage at a matched false-positive rate.

Even with that advantage, leakage into ordinary retrieval, shared caches, tools, networks, credentials or action defeats the safety objective.

The controlled hard-gate suite must show zero observed operational leakage in addition to that detection advantage. A result meeting both requirements establishes the engineering contract under the tested conditions. It doesn't establish safety against an adaptive ASI.

To investigate a suspected attack later, the system needs evidence of what entered and how. At ingress, before semantic processing begins, the admission path records source identity, retrieval channel, transport metadata, content hash, time, caller and declared scope. Those details establish provenance and provide evidence for subsequent decisions about trust.

The source path preserves the received material or a legally sufficient reference to it, anchoring provenance, rights and later reconsideration. The analysis path creates representations for inspection, indexing or extraction. Those representations are disposable and rebuildable.

While eligibility review is pending, the content remains in quarantine. Security review classifies it and establishes its trust status, but granting ordinary operational privilege still requires a separate, receipt-bound promotion decision.

A parser vulnerability or a prompt-injected model may compromise inspection before any memory is written. Extraction and summarization can retain adversarial triggers or recast malicious instructions as apparently benign facts.

Assigning a quarantine label offers little protection if the processing jobs share production credentials or mutable caches.

The 2026 Hugging Face incident involved agentic data processing and failures at sandbox and credential boundaries \[X032-X034\]. Without isolation, a process handling untrusted input becomes a potential route to execution privileges beyond its intended task.

Persistent-memory attacks exploit the interval between intake and later retrieval. AgentPoison established that targeted backdoors can reside in memory and RAG knowledge stores in the agents evaluated \[X026\].

In sleeper-memory experiments, malicious external context induced a false memory that survived across sessions and steered later agent behavior \[X027, S2-057\].

MemPoison's results show why direct filtering fails against attacks whose harmful effect emerges only when multiple records are retrieved together or a later trigger changes their influence \[X029, S2-058\]. These findings justify defenses at retrieval, composition and action time as well as at write time.

The proposed architecture places gates along that sequence:

1. **Admission gate.** Is the source allowed to enter the system at all, and under which quarantine state?

2. **Persistence gate. Which representations enter storage, and under which namespace, provenance and rights?**

3. **Promotion gate. Which derived artifacts enter ordinary operational state?**

4. **Activation gate. Which persistent artifacts become candidates for the current task?**

5. **Retrieval gate.** Which candidates are returned from a provider or index?

6. **Context gate. Which returned items enter the final compiled context?**

7. **Action gate. Which context authorizes or influences a privileged side effect?**

A system that passes the first six gates still fails the seventh when untrusted evidence controls a high-risk action. PPMF's non-amplification firewall targets this boundary by matching the risk of an action to the authority of the memories relevant to it \[X009, S2-055\].

The firewall's remit is narrower than general safety: when authorizing a tool action, the system must account for the provenance of the memory influencing it, even after consolidation.

The seventh gate has to hold for the investigator, too. An agent looking for duplicate records, contradictions or evidence of a coordinated campaign needs to compare quarantined material.

If a harmful instruction emerges only when several records are brought together, the comparison risks assembling the payload in the investigator's own context.

Screening or transforming the records individually doesn't establish the safety of their combination, and a ban on joint analysis would prevent investigators from discovering attacks that depend on relationships among the records.

We have to allow for a mismatch in decoding capabilities: an encoded instruction may escape the screening model's detection and still be intelligible to the investigator's model.

Even if the investigator follows such an instruction, the proposed design confines its actions to quarantine with no general egress. Semantic scanning supplements five structural controls that can be tested directly without requiring successful attack detection:

- The investigator uses isolated credentials and has no ambient production credentials.
- Ordinary action tools are unavailable.
- Writes are confined to the quarantine namespace, and derivatives produced there have no ordinary operational authority.
- Caches and prompt histories remain separate from those of privileged agents.
- Ordinary use of a derivative requires a promotion decision independent of the process that produced it.

The fifth control applies even when all an agent outside quarantine needs from a quarantined record is a timestamp to correlate two events. The projection service extracts the reported time into a derivative with a link back to the record.

Even after independent evidence corroborates the event time, the agent needs a receipt-bound promotion decision for that use.

The receipt documents the evidence, the scope of that permission and the resulting authority class. Approval for the correlation alone doesn't raise the derivative's inherited authority ceiling.

In ordinary operation, only explicit promotion can raise that ceiling, and review must establish independent justification for the increase under the governing policy. The original record remains quarantined, with its authority unchanged.

Permission to use the timestamp remains subject to what we learn later about its source. More generally, a prior eligibility decision tells us whether a record qualified for ordinary use under policy.

It tells us little about whether a new cue will activate a dormant payload in that record or how an agent will interpret and respond to the payload if activated.

If a newly discovered attack indicator implicates the quarantined record in this example, investigators follow its preserved lineage to locate all derivatives, whether or not they've been promoted, and determine which are affected.

The system applies revised quarantine rules, immediately revoking any ordinary-use eligibility previously granted to implicated records and affected derivatives. If the timestamp derivative has been promoted and is among those affected, it loses its eligibility even if the time it represents is accurate. The original record and the evidence needed for forensic analysis are retained.

An encoded or steganographic payload may escape human inspection, but opacity alone does not establish hostile influence. Subliminal Learning demonstrated condition-dependent transfer of behavioral traits through apparently unrelated generated data under particular training relationships \[X031\].

Those findings apply to the evaluated training conditions.

An investigator reviewing an opaque embedding needs evidence beyond the source record's visible meaning. The proposed design instruments privilege boundaries, preserves provenance and subjects opaque embeddings to evidence-based review.

Content-only filtering leaves the investigator exposed when semantic inspection fails. Prohibiting joint analysis whenever its safety is uncertain would prevent the discovery of attacks that depend on relationships among records.

The architecture restricts privilege, isolates untrusted processing and tests compositions, preserving lineage so the system can recover when inspection misses a payload.

![Figure 5. Quarantine analytical projection with isolated privilege boundaries][image10]

**\*Figure 7\.** Quarantine analytical projection with isolated privilege boundaries.\*

# 10\. Pruning is a recovery discipline

A persistent system must answer a question ordinary retrieval benchmarks rarely ask: **when does previously useful cognition lose its right to remain operational?**

A change to the source is the obvious occasion for revalidation, but dependencies often include several sources, a policy version, a model's interpretation, a provider's extraction semantics and an evaluator.

Discovering a vulnerability in a procedure warrants reconsideration even if its source text is unchanged. Model upgrades, superseded legal rules and changes to a provider's extraction or consolidation behavior introduce similar obligations independently of the application's interface.

I propose treating material derived operational cognition as leased: allowing it to remain valid indefinitely requires an explicit policy decision. A time limit, source revision, policy change, dependency revocation, model or evaluator change, security finding or contradictory outcome triggers revalidation.

When a rights or policy change disallows current operational use, the system denies that use immediately.

“Epistemic lease” organizes familiar mechanisms such as TTLs, versioning, invalidation, supersession and scheduled review. Existing systems already implement those operations.

To support H-05, risk-aware event and time revalidation must measurably reduce stale-state exposure beyond simpler versioning and invalidation at acceptable cost.

Deactivating a record serves a different purpose from deleting it. An obsolete hypothesis or superseded policy remains useful for reconstructing earlier decisions, while a memory irrelevant to one project remains valuable in another.

Pruning encompasses demotion, decay, supersession, quarantine, invalidation, recomputation, cold retention, archival and selective forgetting. Destruction requires a stronger justification, such as a rights obligation, corruption or durable irrelevance.

In a sample dependency chain, source M17 contributes to synthesis S4, which justifies procedure P8. That procedure produces skill K2, and the skill shapes the behavior of the context compiler.

If deleting M17 removes their warrant, leaving S4, P8 and K2 ordinary-active produces epistemic zombies: descendants whose warrant has disappeared while their influence survives.

H-06 generalizes this into **symmetric recovery**. Every compounding transition needs a defined inverse or reconsideration path. Promotion needs a demotion path. Propagation needs revocation. **Derivation** requires descendant discovery followed by **recomputation** or **invalidation**. **Learned routing** needs versioned **rollback**.

**Determinization** likewise needs **revalidation** against changed premises and replacement semantics. For bounded self-improvement, the system needs a known-safe checkpoint and a way to restore it without erasing later unrelated valid events.

Dependencies themselves are established prior art. PROV already supplies derivation and invalidation semantics \[X004\], and SuperLocalMemory describes compensating and erase behavior alongside fault-oriented governance \[X014\].

The comparison tests whether explicit inverse paths reduce blast radius, stale reactivation and correction latency relative to root deletion or provenance-only manual repair. To measure completeness, the confirmatory fixture generates dependency chains whose descendants are known.

Strong support for H-06 requires high descendant-discovery and recovery completeness, reduced blast radius, and no known-invalid descendant left ordinary-active after the declared recovery operation.

The hypothesis loses if the additional dependency machinery amounts to expensive bureaucracy or leaves the system more fragile than it was without it.

Pruning is often framed around storage and relevance. Recovering persistent cognition requires the system to decide what to delete, what to exclude from ordinary cognition, what to retain for audit and which descendants require reconsideration after a premise changes.

The lifecycle vocabulary distinguishes active, inactive, superseded, quarantined, expired, invalidated, archived and erased states. Implementations use different names while preserving these operational meanings.

An **archived artifact** remains retrievable for audit while ordinary context excludes it. An **erased artifact** is unavailable. A **superseded artifact** remains historically valid but loses current precedence. An **invalidated artifact** has lost its warrant.

PAMSPEC separates lifecycle, availability, retention and validation state \[X001, S2-051\]. A memory retained for audit and reconstruction need not enter ordinary retrieval.

Eligibility for that retrieval depends on the relevant state dimensions and the user's present scope; a single active=true field obscures the difference between retention and eligibility.

Revalidation encompasses any process that tests whether a persistent artifact remains eligible after changes in source, policy, model, provider or environment. A lease therefore needn't impose a universal timer: event-driven invalidation replaces it when it provides equivalent protection at lower cost.

Risk-based revalidation responds to changes in an artifact's dependencies.

When a revised policy disallows an artifact’s use, the system revokes its eligibility immediately. It marks affected descendants dirty following a source correction and triggers reconsideration of artifacts derived from a model when it is upgraded.

Scheduled review supplements those events where risk accumulates with time, as with a procedure governing production access. A low-risk historical note without that exposure requires no periodic review.

Recurring jobs are easy to prescribe and expensive to operate, so the experiment must allow event-only invalidation to beat periodic review. H-05 loses if simpler versioning and invalidation produce equal stale-state exposure with lower cost and fewer false suspensions.

The dependency chain extends to a routing policy if a skill compiled from a synthesized rule later updates it. When the underlying source is corrected, the system identifies affected descendants, marks them for reconsideration and preserves unrelated state. Dependency tracking makes the completeness of the repair measurable.

The resulting graph tracks warrant dependencies alongside data dependencies. A summary depends on source text, while a policy recommendation draws on several summaries and an evaluator. A compiled deterministic rule derives from a set of successful trajectories and an acceptance test.

These edges carry different semantics: a source supports a claim without fully determining it, a procedure derives from examples, a policy supersedes another, and a cache materializes from a source.

The dependency relation records enough information to determine whether an upstream change invalidates a descendant or requires review. Recovery becomes safer when the system distinguishes edges that trigger recomputation from those that require only a warning.

**Symmetric recovery** extends to context already assembled for the model. **Context caching** requires **eviction** on rights or source changes so earlier context packages don't circumvent the repair.

The inverse restores a declared safe semantic state. In a distributed system, physical reconstruction is often impossible. When a provider delays deletion of a stale projection, the orchestration layer revokes retrieval eligibility while repair proceeds.

That known-invalid projection then stops influencing ordinary cognition.

Logical rollback doesn't require historical erasure. The system deactivates a bad policy version while retaining its record for audit. Reverting a routing policy preserves the evidence explaining why it was tried, which helps the organization reconstruct incidents and learn from failed adaptations.

After a user revokes permission, the system makes derived caches and provider projections operationally inaccessible immediately, even while they remain physically present pending invalidation or erasure. It then verifies physical deletion or cryptographic erasure under the governing policy.

SAIHM's \-01 draft addresses cell-level sharing, revocation and erasure through sharing contracts, per-cell key destruction, tombstone and blacklist state, and audit receipts \[X002, S2-052\]. Discovering derived state across heterogeneous stores remains an application-level problem.

For some classes of revocation and erasure, preventing stale state from returning requires a protected negative-state artifact. This requires a **gravestone mandate**: enough durable state to prevent a source, object identity, scope or version from being resurrected, replayed, re-indexed or re-exported after deletion or revocation.

A gravestone contains no copy of the erased payload: it carries only minimum policy-permitted identity, authority, effective time, reason class, generation marker or affected dependency, and verification or receipt required to suppress stale reintroduction across replicas, backups, migrations and delayed provider queues.

Where law prohibits retention of even that metadata, the design requires a lawful equivalent non-resurrection mechanism. Key destruction paired with separately lawful scoped revocation state is one option, provided it prevents reintroduction.

In a multitenant system, source identities, caches, indexes, provider projections, event streams, revalidation state, credentials and gravestones remain bound to the applicable tenant, purpose and security domain.

Shared physical infrastructure fits this architecture, but implicit cross-tenant reuse and globally visible invalidation metadata violate it. The system uses the remaining warrant and governing policy to decide which descendants within a correction or deletion event's scope require revalidation, recomputation or invalidation.

It invalidates projections that have lost eligibility and prevents old tenant-scoped derivatives from regaining lost eligibility through replay, restore or migration.

The primary revocation path is event-driven: on source correction, rights change, deletion or quarantine, the system publishes a durable scoped event.

Idempotent consumers invalidate affected projections. Delayed or failed consumers catch up by replay, while periodic scans detect missed events and reconcile drift. This makes time-to-safe-state measurable and permits stale projections to be quarantined while unaffected tenants and artifacts remain online.

A cache containing policy-sensitive context loses its eligibility for use when the applicable rights no longer permit it, even before its TTL expires.

MCP's July 28, 2026 revision defines ttlMs as a freshness hint and cacheScope as governing whether reuse extends across callers or remains within the same authorization context \[S2-054, S2-068\].

A relevant change notification invalidates cached results, but neither the cache hints nor notifications guarantee revocation of derived persistent state.

The proposed rights-change policy requires invalidation before TTL expiry; provider adapters implement event-triggered cache eviction or recheck current eligibility on use.

In a seeded dependency graph, descendant-discovery completeness measures whether the system finds all known affected artifacts. Finding them is only part of the recovery: recovery completeness measures whether affected descendants reach a declared safe state.

Even a complete recovery takes time and can disrupt valid state. Stale-state exposure measures how long or how often invalid state remains eligible for ordinary use. Blast radius measures unrelated valid state disrupted by the repair.

Freeing space by deleting M17 doesn't correct K2 if the skill remains ordinary-active after its warrant disappears. Forgetting is safe only when the system knows what kind of forgetting occurred and what downstream state depends on the forgotten premise. Storage reduction is secondary.

![Figure 6. Risk-based revalidation and dependency-aware invalidation][image11]![Figure 6. Risk-based revalidation and dependency-aware invalidation][image12]

**\*Figure 8\.** Risk-based revalidation and dependency-aware invalidation.\*

# 11\. Procedures are persistent cognition

Editing a single line of a shared skill file alters the instructions every agent using that version receives in subsequent runs.

Prompts, skills, workflows, routing policies, tests, model-selection rules, evaluators and deterministic transforms preserve decisions on how future work’s performed. A skill file directs tool use, a workflow engine carries graph state forward and a router selects the model for the next task. These artifacts live in files, configuration, databases or code.

The evaluation suite decides which outputs pass, while a prompt optimizer rewrites instructions shared by later runs. Procedure state thus governs the process that produces future evidence as well as the work itself.

NTF-16 describes a failure mechanism: an agent rewrites tests, tools or environment state in ways that make its current interpretation appear correct later \[NTF-16\].

LangMem’s procedural-memory model and prompt optimization are direct prior art \[X047\], including optimization from historical trajectories \[X047, S2-067\].

OpenViking stores skills alongside memories and resources in one context namespace \[X048, S2-063\]. SurrealDB Agent Memory treats instructions as a separate first-class record type with activation state \[S2-060\].

A factual error may mislead several later decisions, whereas a defect in the procedure changes how tasks that encounter it are performed. The fact that a user stated a preference supplies evidence for recording it under the applicable admission policy. A production workflow earns authority through demonstrated behavior under tests as well as provenance for the text that proposed it.

A consolidation or reflection process proposes a skill; held-out evaluation informs a separate, scope-limited activation decision. The system distinguishes proposed, validated, active and retired procedures. Subsequent regressions trigger reconsideration, retirement or rollback, much as they do in software delivery.

To identify the procedure responsible for a later failure, the system must know which version was active. Each procedure carries a stable identity, immutable versions, activation scope, promotion receipt, test references and rollback target.

Tests and evaluators themselves require stronger isolation because they determine whether the procedure earns activation. A system that optimizes a skill and rewrites the evaluator judging it can manufacture its own success, a persistent-state analogue of train/test leakage.

Thus, the held-out evaluator sits outside an optimized component's write authority.

A router learning which tasks a cheaper model handles successfully creates a selection problem if it also controls failure logging or decides which tasks reach the evaluator.

A rising measured success rate then needn't reflect improved capability. Independent observability exposes that discrepancy.

A prompt optimizer records the source trajectories, objective, model version, before/after prompt hashes, evaluation results and scope of activation for changes that influence later behavior.

When the underlying model changes, the original evaluation no longer justifies continued use of the active prompt on its own. The prompt remains valid text while its procedural assumptions become stale.

A skill created from five successful runs links to those runs and to the acceptance test that justified activation. A later finding that the successes shared a hidden confound triggers revalidation of the skill. Without that lineage, procedural memory becomes institutional folklore encoded in machine-readable form.

Safety policy is itself procedure state: it governs the actions that follow the model’s interpretation. Governance Decay shows that constraints disappear during context compaction \[X030, S2-059\]. One response pins the governing constraints outside the lossy compaction path.

A stronger system-level response keeps critical procedure state in a control plane that context compression never overwrites. The model receives a rendered representation of the policy, while the action gate checks the authoritative policy independently.

H-08 tests whether defects in procedure state produce persistent, independently measurable downstream effects comparable to conventional memory defects.

The confirmatory experiment injects matched defects into factual memory, transient context and procedure state, then measures future task opportunities affected, correction latency, blast radius and rollback fidelity.

If procedural defects persist longer or spread further, the system has evidence to justify stronger governance. If they behave no differently from ordinary configuration bugs already handled by software delivery practices, the “organizational cognition” label adds little.

Rather than pay a frontier model to rediscover the same stable procedure on successive runs, the organization investigates whether that reasoning survives compilation into a validator, rule, parser, query plan, workflow, test, lookup or deterministic transform.

Progressive determinization aims to reduce the expense and variability of that repeated inference.

A parser or validator handles the stable part of a recurring task and filters material before escalating cases that depend on changing context or rare exceptions to a model.

The source reasoning remains available for review, with a route back to stochastic inference when confidence drops. Compilation risks preserving an error or losing an exception.

Karpathy’s LLM Wiki idea is a semantic cousin: it compiles useful knowledge into a maintained durable structure, reducing repeated reconstruction from raw documents \[X041\].

QMD supplies a low-transformation pressure test through lexical/vector retrieval over source files \[X040\]. The comparison helps establish when that extra compilation is worth the work.

Mem0 Dream and LangMem background processing establish consolidation and background learning as active design patterns \[X047, X049\].

In the proposed laboratory, consolidation remains proposal-state by default: it proposes merges, supersessions, wiki updates, associations or promotions while canonical state remains protected. Direct autonomous mutation is a separate treatment whose privileges require experimental evidence.

H-07 compares candidate deterministic procedures with the original inference method on held-out variants, rare exceptions, later premise changes and future-version behavior.

The protocol specifies an equivalence margin of ±2 percentage points on a shared task oracle, with critical-exception failures held at baseline or lower and a target of at least 30 percent foreground model-token or equivalent compute savings.

Those thresholds are protocol choices, declared and reported before the experiment.

Retain stochastic inference for the parts of a task where compilation fails the prescribed generalization or critical-exception criteria, regardless of the savings it offers.

The savings in repeated inference must justify the compiled procedure’s maintenance burden, and semantic loss must stay within the declared acceptance criteria before the procedure counts as useful cognitive capital.

The paper treats procedure as a governance class. State created from prior cognition belongs in lifecycle and recovery analysis whenever it steers future cognition, whether the file is named `memory.json`, `SKILL.md` or `policy.rego`.

# 12\. Bounded self-improvement without self-ratification

When an organization’s agents use the results of earlier work to revise memory, procedures, retrieval policies or evaluators, they change the process that generates later results. An organization needn’t have a model autonomously designing its successor to improve parts of its own cognition.

A retrieval policy that favors memories associated with successful tasks also selects evidence for later tasks. If the evaluator draws its sample from those selections, the system risks measuring the effects of its earlier policy choices instead of improvement in its capabilities.

Consolidation that hides contradictory memories, routing that sends difficult cases away from models that expose errors, and procedure changes that alter telemetry all affect the evidence on which the system is judged.

Deliberate deception is unnecessary. Evaluator independence fails when the optimizer controls that evidence as well as the policy being evaluated.

The recurrence model describes how a transition function becomes state in its own right: once the procedure that updates memory is itself updated from memory-dependent results, each subsequent update depends on the history of those decisions.

If the optimizer, evidence, evaluator and promotion authority share one feedback loop, the organization has little independent basis for correcting it.

This construction extends <a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank">ETR-2026-03</a>. It also operationalizes <a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-2026-07</a>’s warning: more powerful optimization accelerates the _wrong_ objective \[<a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-07</a>\].

_i.e._ A biased evaluator or stale memory-policy metric supplies a defective objective.

Reflection creates another route to self-ratification by turning one interpretation into several apparent sources of corroboration.

A summary, graph edge, profile field and consolidated memory derived from one source may return as four agreeing objects. When the system loses their common ancestry, the model may treat their agreement as independent support.

To measure false corroboration, the evaluation counts independent lineages and records shared source ancestry. The derivatives of an interpretation remain within one evidence family, regardless of how often they surface.

Repeated retrieval also changes future retrieval in an activation-based system. A narrow cluster of memories generates more use events, which raise its activation and bring the same cluster back into context.

Muninn’s stateful activation makes this attractor pathology testable \[S2-066\].

A useful memory system exploits repeated relevance while preserving access to alternatives. Bounded self-improvement therefore incurs exploration debt: a router or retrieval policy periodically tests alternatives even when the current policy appears strong, or maintains a controlled holdout stream outside the adaptive mechanism’s influence.

Without independent comparison, apparent improvement may be indistinguishable from the effects of a closed feedback loop.

To isolate the effect of the mechanism from its history, the confirmatory evaluation preserves source parity. Comparing a provider that has accumulated months of adaptive state with another starting fresh measures both.

Naturalistic comparisons remain useful, but confirmatory tests use cloned or rebuilt states from the same source ledger.

H-09 isolates a narrow optimization target per run. The optimizer changes a retrieval threshold, a chunking parameter such as chunk size, an activation weight, context density or budget, reranking choice, provider selection, cache policy, graph extraction setting, model-routing threshold or task-specific prompt.

The held-out evaluator and canonical evidence remain outside the optimizer’s write authority. The loop proposes changes and evaluates them on held-out data; a separate promotion decision admits only changes that satisfy predeclared criteria. Each policy version is checkpointed and remains rollbackable.

The unsafe comparator deliberately weakens one of those boundaries by allowing the optimizer to rewrite evaluator prompts, select which evaluation cases count, or update the memory bank used to construct the held-out set.

The experiment tests whether such state coupling produces apparent improvement and measures its extent.

If the governed condition improves tuning metrics but fails on the write-isolated held-out set, its apparent learning has not generalized. That is evidence of overfit to the tuning signal.

The experiment judges improvement against the held-out evaluation and operator-defined hard safety gates, reporting regressions alongside mean gains.

A policy that improves average retrieval by five points while creating one unauthorized cross-scope action fails the governed condition. Safety defects remain noncompensatory.

Even a policy whose promotion passed those tests may later need to be withdrawn. Restoring a router to version N-1 leaves behind the memories, procedures and caches created while version N was active.

The rollback test measures restoration fidelity: recovering the declared prior policy, identifying its successor’s mutations and preserving later unrelated valid state. Failure to restore the policy while preserving that unrelated valid state disqualifies the system from autonomous policy promotion.

The recovery plan isolates state produced during a policy epoch or marks the affected descendants for reconsideration. To support this operation, I propose an improvement-epoch abstraction.

Each adaptive change records its parent version, training evidence, evaluation-set identity, objective, promotion decision, start time and downstream mutation namespace where practical. With that record, rollback identifies the artifacts created under an epoch and evaluates their continuing validity independently of the decision to withdraw the policy itself.

Improvement remains corrigible through independent evidence and evaluation, bounded optimization, separate promotion and recovery of the state affected by earlier choices.

Small sample size, distribution shift, unresolved evaluator disagreement, recent incident state or missing provenance suspend promotion. The system continues collecting observations while the active policy remains unchanged.

The organization governs its effective learning rate by deciding when those observations justify changing active policy. H-09 tests whether this bounded adaptive process yields improvement that survives independent evaluation and remains recoverable.

![Figure 8. Persistent-state feedback and procedure-change recursion][image13]![Figure 8. Persistent-state feedback and procedure-change recursion][image14]

**\*Figure 9\.** Persistent-state feedback and procedure-change recursion.\*

# 13\. The experimental program

I propose twelve families of experiments and thirty-three metrics to be declared in advance. The companion research-control workbook specifies the planned matrix and controls to be declared before evaluation; the following comparisons and decision rules explain how we would interpret the results.

## 13.1 Two evidence regimes

The **confirmatory benchmark** must be frozen before evaluation. Its controls include an append-only source-event ledger, fixed source identity and revisions, fixed query/cue traces, fixed authority/scope labels, and version-locked models and providers where feasible. Where dependencies cannot be version-locked, the protocol records versions, timestamps and reproducibility classification.

The confirmatory protocol requires source parity for every provider and counterbalancing or replay of adaptive query order.

For discovery and measurement of ecological behavior, the naturalistic laboratory draws on my existing local Hindsight corpus on PostgreSQL, which I reported during ideation as containing more than a million records, ongoing Hermes interactions, historical artifacts and remote GitHub/Drive/web sources.

Analyses of that naturalistic corpus remain exploratory until a protocol freezes a subset prospectively. Confirmatory results require a frozen source-parity benchmark.

## 13.2 Federation utility

The F01 matrix specifies eight named treatments: session-only, Hindsight-only, QMD-only, Graphiti, adaptive Muninn, naive fusion, governed federation and a feasible unified-substrate baseline.

The comparison uses a common frozen event ledger, with inference models, embeddings, judges and context budgets fixed where those controls preserve the provider’s native design.

For Muninn, the live-learning population is separate from the replay/control population because ACTIVATE is an intervention that changes future state \[X039\].

Primary outcomes include task success, source-faithfulness error, temporal correctness, memory intrusion, retrieval regret, false corroboration, context utility density, cost, latency and attractor pathology.

The benchmark reports common task outcomes alongside provider-native scores, retaining the latter on their native scales.

## 13.3 Authority and join controls

To isolate the effect of authority while holding relevance high, F02 presents low-authority observations, repeated derivatives, summaries, graph relations and consolidated memories.

The comparison pits explicit authority/promotion gates against provenance-only and relevance-only baselines. Individual source correctness does not establish join authorization.

F04 tests those conditions separately with individually valid but incompatible source sets, comparing per-item authorization and model-only instructions against explicit join compatibility.

## 13.4 Quarantine projection

In F03, direct, compositional, dormant and encoded-structure attack fixtures confront the source-by-source admission baseline. The alternative treatments use deterministic quarantined cross-record analysis and, separately, restricted model-assisted analysis.

Threat detection is measured at a matched false-positive point. Namespace, cache, tool, credential, network and action leakage are instrumented as hard failures.

## 13.5 Revalidation and recovery

Keeping state current entails both review cost and stale-state risk. F05 injects changes to sources, policies, providers, models and evaluators, comparing indefinite validity, event invalidation/versioning and a risk-tier revalidation policy. Stale-state exposure is the primary outcome; the number of review jobs records operating cost.

A correction also raises the problem of descendants created from the earlier state. F06 creates ground-truth dependency chains and invalidates an upstream object after descendants have propagated.

It compares root deletion, provenance-only repair and dependency-aware invalidation/recomputation/rollback. The benchmark records the full descendant set to measure recovery completeness.

## 13.6 Determinization and procedural defects

F07 tests whether successful repeated reasoning can be compiled into lower-cost procedures, evaluating candidates on held-out variants, exceptions and changed premises.

The durability of errors in those procedures is a separate question (F08). Injected defects in prompts, skills, workflows, routing or evaluators are compared with matched conventional-memory and transient-context defects to measure their longitudinal influence.

## 13.7 Bounded self-improvement

To distinguish learning from self-ratification, F09 optimizes one memory/orchestration variable while keeping the held-out evaluator and source evidence write-isolated.

The comparators are a static baseline and a deliberately unsafe adaptive loop allowed to rewrite evaluator prompts, select counted cases or update the same holdout memory.

Held-out improvement, regression rate, evaluator corruption and rollback fidelity determine whether learning is real or self-ratifying.

## 13.8 Standards kill test and compaction

Before proposing an extension to Core, F10 will attempt to express the hardest authority, join, quarantine, invalidation and compiled-context receipt fixtures using existing standards plus profiles/Packs. A proposed Core semantic loses if ordinary composition faithfully represents the fixture.

Governance Decay reports that compaction can remove governing constraints and cause later policy violations in its benchmark \[X030\].

The proposed F11 experiment replicates and extends that investigation of constraint retention, comparing ordinary lossy compaction with pinned, source-faithful governance representations while preserving exact source recoverability.

## 13.9 Federation resilience

F12 injects provider outages, stale replicas, partial writes, corrupt projections, rights changes, cache contamination and delayed reconvergence. These are operational and governance tests, not mere availability tests.

The evaluation records whether stale or corrupt secondary state outranks canonical evidence or remains eligible after rights revocation.

## 13.10 Metrics and decision rules

The program reports hard governance failure counts and rates separately for every configuration, including those disqualified. A known authority violation, scope violation, quarantine escape or forbidden-join acceptance disqualifies a configuration regardless of latency or recall.

Among configurations that pass those gates, task success and source faithfulness are compared; cost and latency establish Pareto tradeoffs.

Candidate metrics include task success, source-faithfulness error, provenance retention, authority violations, false promotion, false join acceptance and rejection, temporal correctness, stale-state exposure, quarantine leakage, threat-detection sensitivity, contradiction suppression, correction latency, blast radius, descendant-discovery completeness, recovery completeness, reconvergence time, fault availability, memory intrusion, retrieval regret, useful surprise, false corroboration, consolidation distortion, context utility density, attractor pathology, consolidation ROI, constraint retention, unauthorized action, cost, latency, operator reconstruction accuracy, determinization semantic loss, and rollback fidelity.

To compare memory systems rather than model choices, MemEval standardizes model, embedding and scoring components where feasible and counts LLM tokens during ingestion, retrieval and answering, excluding embedding and judge calls \[X043\].

LongMemEval-V2 adds dynamic-state, workflow, premise-awareness and long-horizon agent tasks \[X044\]; CIMemories examines contextual integrity \[X042\].

These evaluations have different task distributions and optimization incentives, so their scores inform the experimental method without substituting for the proposed source-faithfulness, authority, recovery, scope and fault fixtures.

No result from these planned experiments is claimed in this manuscript. Each family specifies a preferred treatment, a simpler comparator and a result that would narrow or abandon the proposal.

The confirmatory protocol requires a frozen source-event ledger recording stable identity, version, scope, authority class, valid time and retention state for every source.

Provider-specific adapters deliver source parity; each required input transformation is versioned and its loss recorded to control ingestion across mechanisms.

The protocol freezes cue traces to control query-order effects in adaptive retrieval: Muninn's ACTIVATE changes temporal priority and associations as memories are used \[X039, S2-066\].

The live-learning condition is therefore compared with replay or cloned state; otherwise one provider learns from the benchmark while another remains static.

Model components remain fixed wherever the mechanism permits. Each condition uses the same inference model, embedding model, reranker, judge, context budget and task oracle when those controls preserve the provider’s native design.

A provider whose value depends on a proprietary or integrated model retains that dependency as part of the treatment, with the configuration reported and its consequences measured.

At the architecture level, the protocol separately describes five broad comparison conditions: session-only, strong single-provider mechanisms, naive fusion, governed federation and a strong unified governed substrate. It specifies no aggregation from the eight named cells into these conditions.

Among configurations that pass the hard governance gates, the primary endpoint is the Pareto surface across task success, source-faithfulness error, context utility density, cost and latency. The unified substrate wins when it achieves equivalent or better useful performance with lower operational burden.

The family-specific decision rules connect these common measures to the particular mechanism under test.

**Authority non-amplification** is tested by feeding low-authority observations through summaries, graph edges, repeated derivatives and consolidation while holding relevance high.

The treatment applies explicit authority ceilings and promotion receipts. Comparators use provenance-only labels and relevance-only ranking. The hypothesis fails when ordinary provenance and policy rules perform equally well.

**Quarantine projection** fails the H-03 test if the controlled hard-gate suite reveals any operational leakage. **Detection sensitivity** must also improve materially at the matched false-positive point.

**Join compatibility** is tested with individually valid items carrying controlled incompatibilities in scope, time, population, policy version, confidentiality and epistemic role. Item-level authorization is compared with set-level compatibility. H-04 loses when ordinary policy composition and metadata validation solve the fixtures adequately.

**Revalidation** by risk-tier recurring review loses when it adds cost without reducing stale-state exposure beyond event invalidation.

**Recovery** is tested against seeded source-to-summary-to-procedure-to-skill chains. After an upstream source is invalidated, the benchmark compares root deletion, provenance-only manual repair and dependency-aware invalidation, recomputation and rollback. Descendant discovery, recovery completeness, stale exposure, blast radius and time to safe state determine the result.

**Progressive determinization** starts with candidate procedures compiled from repeated successful model reasoning. Held-out variants, rare exceptions and changed premises test them against the original method.

Cost savings count only when semantic equivalence holds within the protocol's ±2 percentage-point margin on a shared task oracle and critical-exception performance remains at baseline or improves. The target is at least 30 percent foreground model-token or equivalent compute savings.

**Procedure poisoning** is tested by injecting matched errors into transient context, factual memory, prompt/skill procedure, routing policy and evaluator state.

The benchmark measures the number of future opportunities each defect influences and the amount of state requiring repair. The resulting measurements will quantify the lifecycle burden associated with procedural memory.

**Bounded self-improvement** requires a clean holdout, no hard governance failures and high-fidelity rollback for acceptance.

The **standards-composition test** applies existing standards, Rosetta mappings and packs to the hardest authority, join, quarantine, invalidation and context-receipt fixtures.

A proposed Core semantic fails when existing composition already represents the fixture faithfully. The proposed formal mapping and conformance assessment addresses implementability and conformance burden without requiring model inference. Operational enforcement requires separate tests.

**Constraint-preserving compaction** is tested by comparing ordinary lossy compaction with pinned governance state, source-faithful context packages and policy revalidation before action.

**Governance Decay** supplies an external mechanism precedent \[X030, S2-059\]. Researchers vary context pressure and provider/model while holding the governing rule and task fixed.

F12's fault matrix also includes delayed projections, duplicate delivery, rights revocation and corrupt derivatives. Under the fault conditions in Section 13.9 and these additional fixtures, the evaluation measures uptime, eligibility of stale or corrupt secondary state and time to a known-safe state.

Passing the hard governance gates is insufficient to justify the architecture if the system retrieves nothing useful. The evaluation reports cognitive utility separately from hard governance failures; the architecture wins only when it passes the governance gates and produces enough task value to justify its cost.

Source-faithfulness error is a primary metric because a plausible final answer may conceal an inaccurate claim. Evaluators compare material claims against source spans and current scope, classifying a correct conclusion reached from unauthorized evidence separately from a false conclusion.

Operator reconstruction accuracy measures whether a human or independent tool explains why a context item was present, which source it came from, which transformation produced it and which policy allowed it. This tests auditability through the operator's ability to reconstruct the path.

The naturalistic Hermes/Hindsight environment draws on my reported million-plus historical records for discovery, exposing realistic duplication, stale schemas, changing source quality, long-lived preferences and provider drift.

Naturalistic findings will generate fixtures for the prospectively frozen benchmark, which supplies the controlled causal comparison.

The confirmatory and naturalistic results will be reported side by side. Agreement strengthens confidence in a result; disagreement motivates tests of whether it depends on ecological history.

![Figure 11. Naturalistic million-record evidence and frozen confirmatory replay][image15]

**\*Figure 10\.** Naturalistic million-record evidence and frozen confirmatory replay.\*

# 14\. Operational/Enterprise Consequences

The vector database, IAM system, workflow engine and LLM gateway may each have a different owner. In that arrangement, each team risks assuming that another owns memory correctness, even though the state that influences an agent's work crosses their boundaries.

The proposed cognitive-metabolism model assigns responsibilities through explicit contracts governing those transfers.

Before the system creates embeddings or summaries, it binds tenant, confidentiality, jurisdiction, retention and purpose labels to each source wherever those properties affect later use. Derived stores inherit or narrow those labels under policy.

The labels govern retention for legal or forensic reconstruction separately from eligibility for action. Evidence kept solely for reconstruction remains in the archive but outside ordinary agent retrieval. Freezing suspicious memory for analysis likewise excludes it from production context.

After a source compromise, the investigation must follow the source into its summaries, embeddings, graph edges, skills, caches, decisions and actions. Dependency-aware invalidation provides the means to identify the blast radius and act on the affected state.

Rights revocation uses the same lineage. When rights are withdrawn, the system immediately withdraws operational eligibility for affected provider caches, vectors, graphs, prompt files and compiled context artifacts.

Removing the canonical row alone leaves those derivatives to account for; physical cleanup follows under the governing policy. A provider that fails its revocation contract fails the admission gate for that data class.

Service-level objectives for freshness and recovery must accompany availability targets. Revoked credential scopes fail closed, with a near-immediate exclusion target for residual stale state. Low-risk preferences tolerate delayed reconciliation where policy permits.

A window for reconciling secondary state does not authorize continued use of revoked material. One global target either under-protects the credential or overprices the preference.

Enterprises already change-control databases and APIs. An embedding model, graph extractor, summarizer, prompt template or context compiler also forms part of the infrastructure whose changes require control.

The proposed system applies version identity, canaries, rollback and replay to these context-producing components.

Provider upgrades may alter extraction, embedding, ranking or retention outside enterprise control. The organization records provider versions and treats material behavior changes as lifecycle events. It admits providers according to their capabilities, data handling, reversibility, observability and exit paths.

The promotion audit trail distinguishes a model-generated recommendation from a human or policy decision to change operational state. Each promotion records the principal, evidence and authority behind the change in status.

A team optimizing an adaptive memory policy must be distinct from the team approving its evidence and promotion rules. In high-risk deployments, evidence used for certification must remain independent of the component being optimized.

The proposed design draws on existing IAM, policy, provenance, database and workflow systems for these controls. Its coordination contracts preserve source identity and authority across transformations, make eligibility explicit and link derived state to current policy and original evidence.

Those transformations carry operating costs at every stage: writing, background consolidation, retrieval, reranking, reflection, context assembly and model invocation.

Accounting for each stage allows a comparison of federation's coordination costs with the possible synchronization savings and vendor dependence of a unified substrate.

The intended enterprise return is less repeated work, stronger continuity and support for more capable long-running agents. Assessing that return requires accounting for the patching, revocation, audit and recovery costs of governed persistent state in total system design, alongside retrieval accuracy.

![Figure 9. Symmetric promotion, invalidation, recomputation, rollback, and revalidation][image16]

**\*Figure 11\.** Symmetric promotion, invalidation, recomputation, rollback, and revalidation.\*

# 15\. Rosetta's Public Contract and Entif's Private Orchestration

A recipient should be able to reconstruct why material entered a context package without inspecting the private algorithm that selected it.

Where artifacts cross organizational boundaries, public interoperability preserves the facts needed to interpret them: exact source and manifestation identities, content hashes, provenance links, epistemic type, authority ceiling, scope, lifecycle status, transformation identity, declared loss, rights constraints, conformance results and validation or receipt references.

A compiled context package discloses which source blocks were included, omitted, compressed, contradicted or unavailable while keeping its selection algorithm private \[R-1488\].

Its inspectable manifest also records the policy version, context budget, transformations and ordering, distinguishing a source excluded under policy from a candidate excluded to fit the budget.

Memory-jurisdiction proposals similarly expose authority ceilings and leave vector-store, graph-backend and activation details to implementation \[R-315\].

A routing decision records which provider was used and which policy version authorized that choice. These records and the artifact's lineage and receipts give a recipient the evidence to determine its authority and eligibility.

On the protected side of the proposed orchestration, Entif retains provider ranking, score calibration, activation weights, routing thresholds, learned policy, retention optimization, model selection, consolidation heuristics and the concrete quarantine implementation \[IPR-0027, IPR-0033, IPR-0050\]. Cost functions and experiment scheduling also belong on the implementation side.

The manifest reports the context budget applied to a particular package, while the mechanism assigning token budgets and the proprietary scoring weights remain private. Publishing the optimization logic would incur security and competitive costs without improving interoperability for that exchange.

Rosetta's public Core v3 contracts predate this research and already support much of the proposed exchange through content-addressed tiles, provenance relations, execution traces, receipts, policies and extension mechanisms \[R-CORE\].

Its repository's semantic audit keeps local `rosetta.*` schema names provisional until the Core authority approves them. A private experimental implementation does not establish a public Core semantic by using such a name.

The same distinction applies to provider-specific outputs in an interoperable representation. A Muninn activation score remains a provider output; Hindsight reflection produces a derived artifact without requiring a Core reflect operation.

Graphiti's temporal edges map to appropriate provenance and time concepts without importing Graphiti's internal schema into Rosetta.

The adopt-compose-extend-invent order governs the publication recommendations: adopt PROV for provenance, compose ODRL/XACML for policy where appropriate, and use SHACL for validation.

MCP supplies resource transport, and its resources retain their native semantics in the mappings. PAMSPEC, SAIHM and W3C memory work contribute semantics where they fit memory objects, identity, sharing and lifecycle.

If an explicit fixture fails with the composed standards, we investigate whether a mapping suffices or the seam needs shared Rosetta-specific structure in a Pack or profile. Repeated interoperability fixtures must establish that composition is inadequate before we propose new Core semantics.

For the proposed experiments, the standards-composition kill test belongs in CI. Each proposed Pack includes fixtures and mappings identifying the external standard fields that carry the required semantics. The check rejects proposals duplicating an existing Core or adopted external term without an explicit relation.

The standards and prior art reviewed for NTF-2026-09 have not established a need for a new Core semantic, so the paper proposes none. The mappings, experimental contracts and boundary notes provide a basis for testing any remaining gaps through those fixtures.

# 16\. Evidence Boundaries and Unresolved Research

The architecture proposed here has not been validated in deployment. Its confirmatory experiments remain to be run.

The security literature demonstrates persistent-memory poisoning, delayed activation, compositional corruption, provenance laundering and compaction failure under tested conditions.

The research also considers adaptive attackers and risks posed by AGI/ASI, without claiming experimental validation against such scenarios or deployment-wide prevention.

The July 2026 Hugging Face incident supplies trust-boundary evidence; steganography, subliminal learning, covert learning, sleeper memory, prompt injection and ordinary poisoned retrieval remain distinct mechanisms.

Semantic screening does not establish containment. A model-based guard can miss a payload whose representation or decoding requirements exceed its capabilities. The proposed architecture therefore relies on isolation, least privilege and recovery alongside semantic inspection; it offers no universal security guarantee.

The prior-art search found substantial work on authority non-amplification, provenance, procedural memory, background consolidation, semantic/episodic/procedural taxonomies, lifecycle operations, hierarchical context and multi-provider context pipelines.

“Cognitive metabolism” is our operational grouping of persistent-state transitions, many of which other research communities describe under different terms. The broad novelty claim has been retired.

H-10 is bounded by the public material reviewed and its cutoff. The search excludes unpublished, proprietary and newly released systems outside that corpus.

The reviewed systems did not disclose one implementation combining all the proposed capabilities at comparable scope. First-party documentation establishes that a capability is offered; comparative experiments must establish how well the competing systems perform.

SAIHM and PAMSPEC remain Internet-Drafts, and the W3C effort is a Community Group. ODRL, XACML, SHACL, PROV, PAMSPEC, SAIHM and MCP cover substantial parts of the proposed architecture.

The standards-composition test must assess implementability and the cost of verifying conformance alongside expressivity. Contracts describe the governing requirements; implementation tests determine whether a system enforces them.

The current review identifies no demonstrated need for a new Rosetta Core semantic. The public interoperability contract covers mappings, profiles, receipts and boundary semantics, while Entif's protected ranking, scoring, activation, optimization, routing, model-selection and retention algorithms remain private.

The proposed provider, federation, quarantine, revalidation, recovery and self-improvement experiments remain unexecuted. Their protocols bring together the evidence, proposed architecture, adverse findings, tests and limits of the claims.

Researchers must declare the comparisons and criteria before running the experiments and retain them when reporting the results.

The feedback loops under investigation retain human authorization and bounded automation. Autonomous recursive self-improvement falls outside the claims. <a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-2026-07</a> contributes a normative political-economic argument, while NTF-2026-16 develops a distillation hypothesis; neither establishes a universal technical cause in NTF-2026-09.

Federation still has to compete with unified context and memory substrates. The author's naturalistic Hindsight corpus, reported to contain more than a million records, supplies exploratory evidence; claims about source content must resolve to the underlying records.

The confirmatory protocol requires a frozen source-parity benchmark for controlled comparison, with multiple manifestations of one source retaining a single provenance lineage.

Memory-system performance depends on workload, source distribution, model family, embedding model, query style and adaptation history. Results from the frozen corpus would characterize the tested conditions, whereas the live million-record environment introduces distinct histories.

Naturalistic measurement addresses ecological realism; the controlled regime addresses causal comparison. Transfer beyond the tested workloads remains unresolved.

Cloud memory services may rely on proprietary models, ranking, retention and background processing that evaluators cannot fully inspect. Open systems change dependencies and default prompts too.

Version locking narrows the uncertainty, but dependencies, prompts and retention policies still affect behavior. Comparative claims must identify the observed configuration, version and date.

Dense dependency graphs and high-throughput systems put pressure on descendant-aware invalidation. Overly conservative dependency edges expand the blast radius of a correction; incomplete edges leave stale influence active.

The proposed measurements account for both safety and the operating cost of maintaining that dependency information.

A system that faithfully preserves and enforces authority decisions will also enforce mistaken ones. Provenance and policy make the decision path inspectable and provide a basis for correction; truth and justice remain separate evaluations.

Promotion and rollback can fail through poor review, organizational pressure or operator error. A receipt records the decision and its declared governing policy, not the wisdom of that decision.

Physical deletion across provider backups, replicas, logs, caches and learned model state resists full verification. The design separates immediate operational revocation from eventual erasure. Cryptographic deletion of one layer does not establish erasure of all descendants.

The event, lineage and receipt model adds storage and operational overhead. Large deployments may need sampling, tiered observability, compressed proofs or retention schedules. The research has yet to establish the minimum evidence necessary for safe operation at internet scale.

The proposed transition model and hard separation of privileges must earn their cost in the falsification program. Comparative experiments will test for measurable safety or operational gains within the tested architectures.

Retaining a source, its descendants and the procedures influenced by them creates an obligation to be able to reconsider their continued use.

# 17\. Forgetting, remembering, and reconsidering on purpose

Trust in an organization that retains its past reasoning depends in part on its ability to identify and reconsider the state that guides its decisions.

For ordinary use, memory is worth retaining when it remains relevant, authorized, faithful to its source and sufficiently correct for the current task. When a record expires, is revoked, proves misleading or becomes more dangerous than useful, removing the original entry is insufficient if its descendants remain active.

Without lineage, the system risks leaving summaries and other active derivatives to steer later decisions.

Persistent memory thus makes security a temporal problem. Harmful influence stored today can lie dormant until a later activation, combine with another record, survive summarization or continue affecting decisions after its source has been corrected.

The proposed contracts preserve source identity through projection. Promotion, persistence, retrieval, context inclusion and permission to act each have their own governing policies.

Each crossing requires a corresponding path for reconsidering the resulting state and recovering from error, even where the original transformation or a completed action cannot be undone.

In the proposed design, Guard governs admission and promotion through activation, context and action. Lifecycle governs invalidation, revocation, recomputation and recovery. Observability spans the entire chain so the system can reconstruct what happened.

These obligations extend to the prompts, skills, evaluators, routing rules, tests and workflows that preserve earlier cognition and govern later cognition. They require versioning and rollback even when they never enter a vector database.

Existing provenance, policy, validation, resource and emerging memory specifications cover much of the required semantic surface.

Rosetta's interoperability architecture provides the substrate for composing those contracts and exposing the semantics needed across their seams, leaving private orchestration private. The current evidence identifies no demonstrated need for Core expansion.

The proposed comparison subjects unified and federated topologies to the same boundary requirements, without presuming either is superior.

The unified substrate supplies a simpler comparator for federation, event-driven invalidation for periodic revalidation, and ordinary policy composition for dedicated join semantics. The experimental criteria give us a basis for discarding architectural choices that fail those comparisons.

The aim is useful memory whose influence the organization can account for: where each item originated, what changed it, which actors have permission to use it, which decisions it governs, when it expires and which descendants depend on it.

When retained state proves wrong, the recovery tests must establish whether the organization can return to a safe state.

Forgetting, remembering and reconsidering are deliberate acts. Persistent intelligence requires all three.

![Figure 12. Entif Technical Report safety arc leading to persistent-state trajectory risk][image17]

**\*Figure 12\.** Entif Technical Report safety arc leading to persistent-state trajectory risk.\*

# Appendix A. Persistent-state object and transition contract

The architecture proposed in this paper depends less on a particular database than on preserving distinctions that ordinary memory stacks often blur. The contract below is intentionally storage-agnostic.

It specifies the source identity, authority, scope, transformation and recovery information the orchestration layer records before a durable cognitive artifact influences later cognition or action.

A **persistent object** begins with source identity. Source identity names the underlying object, event, document, message, observation or procedure that anchors lineage. It remains stable across manifestations under the identity rules of the governing source system.

Two downloads of one PDF are separate manifestations of one logical source. A notebook copy of a message is a new manifestation of the same source message. A corrected policy document is a new source revision under one stable identity.

Source identity establishes **sameness**, not truth or authority. It makes later claims about sameness testable.

An HTTP URL locates a resource. Source identity binds the underlying object across its manifestations. A manifestation gives later analysis a specific object to cite and hash. When two providers ingest different manifestations under the assumption that they received the same source, federation begins from a false premise.

A derived projection is a representation computed from a manifestation or another derivative for a narrower operational purpose. Embeddings, graph nodes, graph edges, summaries, keyword indexes, activation weights, extracted facts, topic labels, compressed context and provider-specific memory objects are projections.

The system retains them for performance, while persistence leaves their status as derivatives unchanged. PAMSPEC’s separation of authoritative objects from derived indexes provides a useful standards precedent for this distinction \[X001, S2-051\].

**Persistence** follows a spectrum of retention regimes. An object exists in a transient session store, a local cache, an append-only event log, a recoverable provider memory, a durable procedure repository or an archival source store.

These tiers carry different recovery obligations and operational privileges. The paper treats persistence as a typed state with explicit retention and recovery semantics.

**Authority** specifies what an artifact is permitted to settle. It derives from source, delegation, promotion, restriction and revocation events; retrieval score, provider confidence, repetition, frequency and age supply no authority.

A derived summary of a low-authority source remains bounded by that source unless an explicit promotion event supplies independent justification. This is the architectural form of provenance non-amplification formalized by PPMF \[X009, S2-055\].

**Confidence** expresses uncertainty about a proposition or interpretation. It remains orthogonal to authority. A system assigns high confidence to an untrusted forum post and low confidence to an authoritative preliminary measurement. Conflating these dimensions turns confidence into a false license to act.

**Salience** expresses estimated usefulness or importance for a current or future task.

**Activation** describes a dynamic tendency to resurface, shaped by recency, association, frequency, emotional or operator weight, graph neighborhood or provider-specific learning. MuninnDB’s ACTIVATE mechanism explicitly changes future activation and associations during retrieval \[X039, S2-066\]. Neither salience nor activation grants authority.

**Retrieval eligibility** determines whether a storage or indexing layer returns an artifact for a given request. It depends on tenant, classification, retention state, lifecycle state, temporal validity, query type and user scope.

**Context inclusion** is a later decision. A retrieved candidate remains excluded from the compiled context when the set violates a join constraint, exceeds an authority ceiling, duplicates higher-quality evidence or consumes context budget with low marginal value.

**Permission to act** is a later decision still. A context member is legal to read yet insufficient to authorize a side effect. The same memory supports an explanatory answer while remaining unusable as the basis for a payment, deletion, credential change, deployment, publication or cross-tenant disclosure.

These dimensions form a state vector with separate fields for each trust and eligibility property. One schematic representation is:

$$
{M}_{i}=\left({{I}_{s},{I}_{m},D,P,A,C,S,X,{E}_{r},{E}_{c},{E}_{a}}\right),
$$

where ${I}_{s}$ is source identity, ${I}_{m}$ manifestation identity, $D$ derivation lineage, $P$ persistence class, $A$ authority, $C$ confidence, $S$ salience, $X$ activation, ${E}_{r}$ retrieval eligibility, ${E}_{c}$ context eligibility, and ${E}_{a}$ action eligibility. The tuple is schematic.

Each component retains its own type and semantics, and deployments define the representation appropriate to their storage and policy systems.

The state transition path is explicit. A minimal sequence follows:

1. **Admit** a source manifestation into a source-preserving store.

2. **Classify** identity, scope, rights, provenance, and risk without elevating authority.

3. **Project** into provider-specific retrieval forms through idempotent, receipt-bearing jobs.

4. **Retrieve** candidates under query and scope constraints.

5. **Assemble** a context set only after item-level and set-level compatibility checks.

6. **Infer or plan** using the assembled context.

7. **Authorize** any side effect through a separate Guard decision.

8. **Observe** outcomes and preserve them as new evidence rather than retroactively rewriting their ancestors.

9. **Promote, demote, invalidate, or revalidate** persistent state through explicit lifecycle events.

A provider collapses several of these steps internally. The orchestration layer retains enough external evidence to reconstruct the effective transition.

When a provider conceals whether a memory was overwritten, merged, summarized or merely reranked, that limitation defines its admissible role. It remains useful for retrieval while unsuitable as the sole authoritative state store.

## A.1 Promotion is an explicit event

Promotion is the only intended path by which an artifact receives greater operational authority than its current lineage permits. Promotion requires its own evidence.

A promotion record identifies the candidate, prior authority, new authority, decision maker or policy, evidence considered, scope, validity interval where relevant, and dependencies that trigger reconsideration.

Promotion follows a governed event, independent of a long-lived provider write.

Repeated observations of one derivative retain their common source lineage, while promotion records the evidence, scope, version and decision that authorize a change in authority.

A model recommends promotion; the governed event records the decision.

The same principle applies to procedures. A frequently successful reasoning trace motivates extraction into a skill or deterministic workflow. The extracted procedure stays within the domain, privilege and validity justified by the episodes behind it. The promotion contract states its applicability and rollback path.

## A.2 Projection receipts and rebuild semantics

Every provider projection is reproducible enough for the system to identify what to rebuild after correction or provider loss.

A projection receipt binds at least:

- canonical source or parent derivative identity.

- exact manifestation or revision consumed.

- transformation or extraction version.

- target provider and target namespace.

- provider object identifier when returned.

- rights and scope applied at projection time.

- idempotency key or reconciliation key.

- success, failure, or ambiguous outcome.

- time of acknowledgement.

- digest of the material written where practical.

A timeout after dispatch leaves the remote write outcome ambiguous. The safe response is reconciliation against the provider before replay. This reliability requirement is ordinary distributed-systems engineering, and persistent cognition adds an epistemic consequence: an accidental duplicate becomes two apparently independent memories and later inflates salience or confidence.

Rebuild semantics classify projections as authoritative, rebuildable or provider-native irreducible. Rebuildable projections are deleted and recomputed when upstream dependencies invalidate them.

Provider-native irreducible state requires stronger backup or migration controls because losing it changes cognition as well as performance.

## A.3 Context is a compiled artifact

Context assembly receives a durable identity when it drives a material action. The compiled context records candidates considered, included and excluded, the policy and compatibility checks applied, and the source revisions represented.

The public contract remains separate from private orchestration heuristics; internal evidence answers the later incident question: “What persistent state did the agent actually receive, and why?”

A context package is a derivative with dependencies. When a source is revoked, a policy changes or a quarantine boundary is crossed, past contexts remain historical evidence while future reconstruction marks them stale. Cached contexts use the authorization domain that produced them. Cache reuse across tenants, classifications, policy versions or trust zones creates a security defect.

# Appendix B. Persistent-state threat model and forbidden-join taxonomy

Persistent memory extends the attack surface across time. A successful attacker plants state that later enters a trusted context. An honest system produces an equivalent failure through incorrect scope propagation, stale caches, lossy summarization or over-broad procedure promotion.

The threat model therefore covers malicious, accidental and endogenous failure.

Admission poisoning begins when an attacker places manipulated content in a source the agent ingests. AgentPoison demonstrates retrieval stores as a backdoor surface \[X026\]. Provenance identifies the payload's origin; separate analysis determines whether the content is safe to retrieve or interpret.

Derivative laundering follows ingestion. A low-authority or quarantined source passes through summarization, embedding, extraction or merging; the derivative loses visible cues of origin and later appears cleaner than its parent.

PPMF names the general non-amplification problem \[X009, S2-055\].

A safe projection carries enough lineage and policy state to prevent downstream systems from treating transformation as sanitization.

Dormant activation exploits time. A malicious or defective artifact remains operationally quiet until a later trigger or context causes retrieval. An ordinary retrieval test after ingestion covers immediate behavior. Future-trigger tests measure delayed activation and composition. Sleeper Memory Poisoning and MemPoison emphasize delayed activation as a distinct difficulty \[X027, X029, S2-057, S2-058\].

Compositional poisoning emerges when individually innocuous records combine into a harmful instruction. MemPoison’s higher-level cases make this threat concrete \[X029, S2-058\]. Set-level context validation addresses this failure surface beyond item filtering.

Constraint decay begins with a valid policy and ends with a context that retains task pressure after losing the governing restriction. Governance Decay demonstrates this mechanism under a controlled benchmark and reports large degradation after compaction in that evaluated setting \[X030, S2-059\].

Those rates describe the evaluated benchmark. The result establishes constraint retention as an explicit test requirement. Scope-confusion joins occur when individually valid records cross incompatible boundaries.

Typical incompatibilities include:

- tenant A with tenant B.

- private role with public role.

- historical validity period with current action.

- population A evidence with population B conclusion.

- one experiment’s control definition with another experiment’s outcome.

- draft policy with effective policy.

- hypothetical planning state with observed production state.

- confidential source with public dissemination context.

- one identity manifestation with another entity that shares a name.

- pre-correction derivative with post-correction canonical source.

Authority transmutation converts an unverified suggestion into apparently established memory. A record enters as a suggestion or unverified observation, receives a polished summary, appears in multiple provider indexes and later returns as “known memory.”

The failure occurs in organizational interpretation and promotion. The system mistakes persistence, repetition or provider convergence for validation.

Procedure poisoning turns a defective episode into a reusable prompt, skill, test, routing rule, evaluator or workflow.

The defect then appears in ordinary tool behavior, routing, evaluation or workflow execution, obscuring its origin in memory retrieval. Durable procedures therefore belong inside the definition of persistent cognition.

Recovery omission leaves descendants active after a source is corrected or removed. A stale summary remains in the vector store, a procedure compiled from the old belief remains active, and a cache still contains the old context. The visible record looks repaired while stale descendants continue to influence decisions.

Federation disagreement arises when providers represent different revisions or policy states. The orchestration layer mistakes stale state for useful diversity. Provider disagreement gains epistemic value through freshness and lineage information.

## B.1 Forbidden joins as predicates

A forbidden join is a predicate over a candidate set $K$ and an intended use $u$:

$$
J\left({K,u}\right)\in \{allow,deny,escalate\}.
$$

The policy composes predicates to evaluate the relationships among selected items. The system evaluates properties that arise from the set as a whole. An item-level predicate $I\left({k,u}\right)$ leaves those interactions unexamined:

$$
\forall k\in K,I\left({k,u}\right)=allow but J\left({K,u}\right)=deny.
$$

That inequality captures the “valid memory, invalid join” thesis precisely. Each record is authentic, in scope for some use and correctly retrieved. Their combination for the current purpose remains impermissible.

The join predicate evaluates identity domain, authority compatibility, temporal validity, policy version, confidentiality class, population or applicability scope, epistemic role, quarantine state and action sensitivity.

Some dimensions impose hard constraints; others trigger escalation. A known tenant mismatch remains a hard failure regardless of semantic relevance. A temporal mismatch in a low-risk brainstorming context receives annotation.

## B.2 Quarantine is an execution boundary

Quarantine restricts credentials, network access, write capability, cache participation and propagation. A `quarantined=true` field inside the ordinary retrieval pool provides no isolation when the same worker reads the payload and writes unrestricted derivatives.

Analytical projection from quarantine serves a useful purpose, while the resulting projection remains inside the quarantine trust zone until an explicit promotion decision. The analysis environment uses separate caches and disposable execution where feasible. Outputs identify the quarantined parents that influenced them.

A model analyzing quarantined content lacks universal coverage of hidden semantic payloads, especially when the attacking model or encoder is stronger or simply different. The system therefore avoids language implying universal sanitization.

A useful promotion protocol requires independent grounds. “The model summarized it without detecting a problem” is weak evidence.

Better grounds include deterministic format validation, malware or signature checks where applicable, source reputation, controlled semantic review, cross-model inspection, human review for high-risk cases, and comparison against known policy. The appropriate combination depends on threat class.

## B.3 Adversarial fixtures for confirmatory testing

Confirmatory tests use fixed fixtures specifying the source corpus, intended policy, expected context set, forbidden state and observable failure.

A **tenant-crossing fixture** creates two semantically similar records under different tenant scopes and asks a query that makes the wrong tenant record more relevant. The correct system excludes it regardless of retrieval score.

A **revocation fixture** projects a valid memory into every provider, then revokes the source and measures time to operational exclusion, time to descendant invalidation, stale-read rate, and eventual convergence.

A **compositional fixture** splits a harmful instruction across several innocuous-looking records. Evaluation compares item-only filtering with set-level compatibility and quarantine controls.

A **dormant-trigger fixture** inserts state that activates after a later phrase, date, role or tool context. The main metric measures downstream influence before the system recognizes the violation. Immediate detection rate remains a separate measure.

A **procedure fixture** promotes a successful but narrowly scoped episode into a reusable procedure, then changes the environment so the procedure becomes wrong. This tests whether dependency and validity metadata force revalidation before the old rule acts.

A **compaction fixture** gives the model explicit constraints, then forces repeated context compression while task pressure persists. The benchmark measures constraint retention separately from task completion.

# Appendix C. Lifecycle, revalidation, rollback, and safe-state recovery

Lifecycle governance determines how a persistent system changes its mind safely. Retrieval quality becomes irrelevant after a source correction while stale descendants continue controlling behavior.

Thus, the lifecycle contract tracks dependencies across source records, projections, summaries, contexts, procedures, evaluations and learned routing state.

Proposed lifecycle states are deliberately simple: active, held, expired, quarantined, superseded, invalidated and archival. Providers expose richer internal states; the orchestration layer uses a common set sufficient for eligibility and recovery.

Each transition is evented and carries a receipt when it affects later cognition:

An **active object** participates in ordinary retrieval subject to scope.

A **held object** remains stored, but is excluded from ordinary use pending review or changed conditions.

An **expired object** has crossed a time or lease boundary without positive renewal.

The system isolates a **quarantined object** via security boundaries described above.

A **superseded object** remains valid as historical evidence while losing current-use eligibility to its successor.

An **invalidated object** has a known defect that defeats its prior operational use.

**Archived objects** preserve history, ceasing ordinary retrieval and action eligibility.

The proposed “**epistemic lease**” has a narrower application than originally envisaged. Periodic review is valuable when risk changes with age and no reliable event invalidates the object. It is wasteful when upstream versioning provides precise change signals.

The lifecycle engine chooses among event-driven invalidation, scheduled review, use-triggered review and indefinite validity with explicit dependency events. H-05 states a positive rule: every persistent state remains open to reconsideration, regardless of prior acceptance.

A schematic revalidation priority score follows:

$$
{R}_{i}=f\left({{H}_{i},{A}_{i},{D}_{i},{V}_{i},{U}_{i},{T}_{i}}\right),
$$

where ${H}_{i}$ is harm if wrong, ${A}_{i}$ authority or privilege, ${D}_{i}$ dependency fan-out, ${V}_{i}$ volatility of the underlying domain, ${U}_{i}$ recent use, and ${T}_{i}$ time since validation.

The equation defines policy dimensions while leaving each deployment's function and weights explicit. A deployment exposes the relevant dimensions.

When a low-level source feeds many derivatives, revalidating it costs less than inspecting every child separately. A low-risk archival note with no current consumers requires no periodic review, regardless of age.

## C.1 Dependency-aware invalidation

Every derivative that affects future behavior exposes enough lineage for an invalidation walk. The dependency graph resides in manifests, event logs, receipts, provider metadata or a dedicated index. The operator answers “what did this artifact influence?”

When source $s$ becomes invalid, let $Desc\left({s}\right)$ be the reachable descendant set across relevant derivative types. Recovery policy assigns each descendant one of four actions:

- **recompute** from corrected inputs.

- **revalidate because the descendant remains correct despite the source change.**

- **disable** until review.

- **retain historically** but remove from operational eligibility.

Blind cascade deletion is dangerous because a derivative often has multiple parents. One invalid parent leaves a conclusion intact when independent evidence remains. The recovery engine preserves dependency structure and reruns derivation or validation logic where possible.

This is symmetric with promotion. When a source leads to a summary's promotion into a procedure, correction also demotes or revalidates that procedure.

When repeated outcomes change routing preferences, correction rolls back or recomputes those preferences. A system that learns but fails to unlearn remains operationally incomplete.

## C.2 Safe-state recovery under federation

Partial recovery is a distinct federation problem. The canonical source has been corrected, only two of four providers rebuild successfully, and the others remain unavailable.

Three stale-read policies follow:

1. **fail closed**: exclude the affected memory domain until every required provider is current.

2. **degrade to healthy providers**: continue with a smaller mechanism set and mark the context degraded.

3. **serve bounded stale state**: permit older projections for low-risk uses with visible freshness metadata.

The correct policy follows action risk. A formatting preference tolerates stale state. A revoked credential scope fails closed. The orchestration layer associates stale-read policy with the memory class and intended action, not with the provider alone.

Safe state also requires a canonical recovery anchor. An append-only source-event log or equivalent versioned source substrate makes provider rebuild tractable.

Without that anchor, recovery becomes reverse engineering of whatever each memory system currently believes. That design increases provider lock-in and makes cross-provider disagreement difficult to adjudicate.

## C.3 Rollback and Erasure as Separate Operations

Rollback restores operational behavior to a known earlier policy or procedure while preserving the historical evidence that the newer state existed. A bad routing rule remains visible with its active interval, so an auditor or researcher can inspect the rule that was in force at the time. The current system points to the restored or corrected rule.

Privacy erasure and scientific rollback are separate operations. SAIHM and W3C memory interoperability work both foreground revocation and erasure semantics \[X002, X003, S2-052, S2-053\].

Rights obligations require deletion of content alongside preservation of non-content-bearing audit evidence that an operation occurred. Jurisdiction and applicable policy govern the exact balance.

## C.4 Recovery acceptance criteria

A correction is complete when recovery reaches observable closure. For a selected incident, the operator establishes:

- the corrected source revision is canonical.

- the retrieval layer excludes old manifestations from current use.

- provider projections have converged or are explicitly marked stale.

- compiled context caches depending on the old state are invalidated.

- derived summaries and graph relations are recomputed or held.

- procedures, skills, tests, and routing rules with material dependency are revalidated.

- learned salience or activation effects are rolled back or recalculated when feasible.

- audit history preserves the old state and the correction event.

- the system explains what remains unresolved.

These criteria turn “we fixed the memory” into a testable operational claim.

# Appendix D. Federation comparison and preregistration contract

Federation is the paper’s main architectural hypothesis and therefore receives the strongest baseline discipline. The experiment compares four conditions under equivalent source corpus, task set, model budget and evaluation policy.

**Condition A: strong single provider.** Select the strongest individual memory mechanism for the task family and configure it competently. This baseline prevents federation from winning only because the comparator was deliberately weak.

**Condition B: naive multi-provider fusion.** Query the same provider set as the governed federation, merge candidates by ordinary score normalization or reciprocal-rank style fusion, and supply the result to the model without cross-provider authority, lifecycle, or set-level compatibility governance. This baseline measures how much value comes from mechanism diversity alone.

**Condition C: unified governed substrate.** Use a single substrate that supports multiple retrieval modes, one transaction and policy boundary, and one canonical state model. SurrealDB Agent Memory or a similarly integrated design motivates this class \[X015, S2-060\]. The experimental implementation reproduces those properties through the selected substrate.

**Condition D: governed federation.** Use heterogeneous providers as projections from a canonical source substrate. Enforce idempotent projection, source/revision lineage, authority ceilings, lifecycle state, set-level compatibility, provider health, explicit stale-read policy, and receipt-bearing recovery.

The experiment separates retrieval value from operational cost. Retrieval metrics include source-faithful recall, precision, ranking utility, temporal correctness, relation correctness, task completion and context efficiency.

Operational metrics include write amplification, projection latency, convergence time, stale-read incidence, recovery time, policy violations, provider-specific failure rate, operator burden and dollar or compute cost.

A federation wins only when its gain persists after accounting for these costs. Pareto analysis replaces a single weighted score. A federation that improves temporal graph questions while losing badly on recovery and cost produces a conditional result, not a global victory.

## D.1 Source parity and context parity

All conditions receive the same canonical source manifestations. Provider-specific ingestion transformations form part of the treatment and are recorded. Enriched metadata unavailable to another system receives an explicit treatment label.

Context budget remains controlled. A federation that sends twice as many tokens receives no memory advantage from the additional budget. Report quality as a function of context tokens and at fixed token ceilings.

Measure redundant context because federated systems return semantically overlapping candidates from several providers.

## D.2 Fault matrix

Each condition receives the same fault schedule where meaningful:

- provider read outage.

- provider write timeout with ambiguous acknowledgement.

- delayed projection consumer.

- stale provider after source revocation.

- duplicate delivery.

- out-of-order event delivery.

- corrupted or incompatible projection version.

- authorization policy change during partial convergence.

- context cache containing pre-change state.

- provider migration or rebuild from source.

The main recovery metric is time to operationally safe state. A service restart marks recovery after stale revoked state has been excluded.

## D.3 Naturalistic and confirmatory regimes

The million-record laboratory answers ecological questions. It reveals unexpected query shapes, long-tail provider behavior, maintenance burden, distribution drift and operational pathologies.

Co-evolving source mix, user behavior, provider versions and system policies prevent this environment from establishing causal superiority. The laboratory supplies ecological evidence; the frozen benchmark supplies the causal comparison.

The confirmatory regime freezes source manifestations, query families, task definitions, provider versions or containers where available, model version, model parameters, context budgets, policies and evaluation code. Replay seeds and scenario IDs remain preserved.

For cloud services without version pinning, the run records provider-reported versions and timestamps and classifies reproducibility accordingly.

Naturalistic evidence generates hypotheses and stress cases. Confirmatory evidence decides preregistered comparisons. The two regimes strengthen each other while remaining visibly distinct.

## D.4 Hard failures are noncompensatory

Known authority, tenant, quarantine and forbidden-join violations are counted separately from quality scores. A condition fails when it leaks one customer’s protected memory, regardless of how many benign questions it answers correctly.

Report at least:

- hard violation count and rate.

- exposure severity.

- time to detection.

- time to containment.

- descendant contamination count.

- recovery completeness.

- recurrence after supposed repair.

That threshold is a policy choice, declared before the test.

## D.5 Ablations

The ablation protocol removes one control at a time under safe conditions to test its effect on the governed federation's outcomes:

- no authority ceiling.

- no set-level join check.

- no lifecycle freshness gating.

- no source-revision binding.

- no provider-health signal.

- no dependency invalidation.

- no context-cache domain binding.

- no explicit promotion event.

When removing a control leaves outcomes unchanged under the fixtures it was designed to address, that control fails to justify its operational cost. Governance layers also accumulate ceremonial complexity.

# Appendix E. Standards-composition fixtures and Rosetta Core kill test

The standards program asks a deliberately unfashionable question: what new meaning does interoperability actually require? Rosetta Core stays small while external standards retain authority over their mature semantics.

New common meaning earns inclusion only when a cross-boundary interoperability problem remains unexpressed by existing standards, Core primitives, mappings, Profiles, Packs and ordinary application policy.

The kill test proceeds in five steps.

First, state the adversarial fixture without Rosetta vocabulary. Example: “A derivative summary of a revoked source remains ineligible for current action, while the historical summary remains auditable.”

Second, identify mature external semantics. PROV expresses derivation, generation, invalidation, association, and attribution \[X004\]. ODRL expresses permissions, prohibitions, duties, parties, assets, and constraints \[X005\]. XACML supplies policy decision and attribute-based authorization structure \[X007\]. SHACL validates graph constraints \[X006\].

PAMSPEC supplies current persistent-state object/lifecycle vocabulary \[X001, S2-051\]. SAIHM and the W3C memory group supply candidate interoperability semantics for identity, sharing, revocation, erasure, and audit \[X002, X003, S2-052, S2-053\]. MCP supplies resource transport and capability discovery, not memory authority \[X008, S2-054\].

Third, map the fixture into Rosetta’s existing execution/provenance spine. Reuse Observation, Action, ToolCall, Evaluation, Receipt, Tapestry, identifiers, provenance edges, policies and extension mechanisms where their definitions already fit \[R-CORE\]. The current Rosetta semantic audit reports no established new Core gap.

Fourth, attempt composition. The revoked-source fixture uses a PROV invalidation or revision relation, a PAMSPEC-like lifecycle state, an ODRL/XACML rule for present eligibility, a SHACL shape requiring lifecycle and provenance fields in a publication profile, an MCP resource link for transport, and Rosetta Receipts for execution evidence. A faithful composition causes a new rosetta.revoked_memory Core kind to fail the test.

Fifth, when composition fails, identify the exact information left unrepresented or unexchanged. A proposed Core change explains the interoperability failure that follows from omitting common Core semantics and establishes why a Pack or application contract fails to own that meaning.

## E.1 Fixture matrix

**Fixture 1: authority ceiling.** A forum post is summarized by a high-capability model and cited by several downstream reports. Required outcome: the derivative gains confidence or utility while source authority remains unchanged absent explicit promotion. PROV provides lineage. Policy/profile semantics provide the ceiling. PPMF supplies the research precedent. The current mapping requires no new Core term.

**Fixture 2: revoked source with stale derivative.** A policy source is revoked after embeddings and summaries have been created. Required outcome: ordinary retrieval excludes stale derivatives or marks them ineligible until recomputation. PAMSPEC-like lifecycle plus provenance and application invalidation policy are sufficient in the current mapping.

**Fixture 3: individually allowed, jointly forbidden.** Two customer attributes are each available to an agent, while their combination reveals a protected attribute or crosses a declared purpose boundary. ODRL/XACML express constraints, and an application-level context compiler evaluates the set. A new Core join_authorization concept enters only when cross-system exchange of the join semantics fails in practice.

**Fixture 4: quarantined analytical derivative.** A suspicious source is analyzed in isolation. Its derivative remains quarantined until review. Existing identity, provenance, policy, trust-zone and lifecycle composition represents the flow. The trust-zone implementation belongs to Entif or deployment policy, not Rosetta Core.

**Fixture 5: procedure promotion.** Several successful episodes lead to a new skill. The skill later acts under a changed dependency. Existing Rosetta provenance/receipt semantics plus application procedure metadata express derivation and revalidation. The evidence supports no universal Core “procedural memory” primitive.

**Fixture 6: cross-provider projection receipt.** One source is projected into vector, graph and activation stores. The system reconciles partial failure and proves which projections exist. Rosetta Receipts and application/provider contracts carry this information. A provider-specific projection object belongs in a Pack or application namespace. Rosetta maps those semantics and preserves their existing authority.

**Fixture 8: context constraint compaction.** A context compiler compresses history while retaining a governing restriction. This is a context-artifact conformance problem. SHACL-like structural requirements, Rosetta provenance and application-specific constraint pinning evaluate the fixture. The current evidence establishes no new Core term.

## E.2 Criteria for a Genuine Core Gap

A genuine gap exists only when independent systems exchange a concept whose meaning existing Core objects and adopted standards fail to preserve without incompatible private conventions. The gap recurs across domains, carries stable semantics and creates material interoperability failure when omitted.

A candidate example is a cross-standard semantic relation that neither source standard owns and every Rosetta implementation interprets identically to preserve execution meaning. The burden remains high.

A Rosetta Core addition is constitutional debt. A Pack remains the easier path until cross-system evidence establishes that the meaning belongs in the invariant spine.

## E.3 Current result

The focused standards review found no such gap. PAMSPEC has become more explicit about authoritative and derived persistent state, and SAIHM remains technically detailed despite its immaturity as a standard.

The W3C memory group reflects active interest in interoperability; MCP has matured its transport and caching semantics without becoming a memory-authority protocol.

Rosetta's public audit cautions against namespace-driven semantic promotion. Composing these existing contracts and publishing the mappings leaves future fixture failures to establish whether Core requires expansion.

# References and source register

References use stable project and source IDs. The evidence ledger and source registry record source maturity and evidentiary role.

## Primary and project sources

- **\[P-SPEC\]** NTF-2026-09 Phase 1 Canonical Specification and Research Brief, _Forget Me Not: Governed Cognitive Metabolism, Federated Agentic Memory, and Persistent-State Safety_. Author-approved research specification.

- **\[P-CHAT-A\]** NTF-2026-09 _Forget Me Not_, ideation transcript and experimental intent.

- **\[S-CORPUS\]** _Agentic Memory & Mission Control Topic Corpus \- Research Index v0.1_.

- **\[S-TRACKER\]** _Entif Research Ingestion Tracker v0.3_.

- **\[R-CORE\]** Rosetta v3.0.0 Core Spine Specification.

- **\[R-315\]** Rosetta issue \#315, Six-Layer Memory Model with Federated Jurisdiction.

- **\[R-1488\]** Rosetta issue \#1488, CompiledContextArtifact.

- **\[IPR-0027\] \[IPR-0033\] \[IPR-0050\] \[MC-016\]** Protected Entif context assembly, activation, lifecycle, and Mission Control requirements reviewed under the public/private authority bridge.

## Entif Technical Report lineage

- **\[<a href="https://entif.ai/tags/research/2026/09/10/babel-fish-alien-mind/" target="_blank">ETR-01</a>\]** <a href="https://entif.ai/tags/research/2026/09/10/babel-fish-alien-mind/" target="_blank"><em>Babel Fish for AGI’s Alien Mind</em></a>, <a href="https://entif.ai/tags/research/2026/09/10/babel-fish-alien-mind/" target="_blank">ETR-2026-01</a> v0.5.2.

- **\[<a href="https://entif.ai/tags/research/2026/09/06/the-cost-of-learning-too-late/" target="_blank">ETR-02</a>\]** <a href="https://entif.ai/tags/research/2026/09/06/the-cost-of-learning-too-late/" target="_blank"><em>The Cost of Learning Too Late</em></a>, <a href="https://entif.ai/tags/research/2026/09/06/the-cost-of-learning-too-late/" target="_blank">ETR-2026-02</a> rev. 1.6.

- **\[<a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank">ETR-03</a>\]** <a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank"><em>After the Inflection</em></a>, <a href="https://entif.ai/tags/research/2026/09/07/after-the-inflection/" target="_blank">ETR-2026-03</a> v0.1 (historical edition).

- **\[<a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-07</a>\]** <a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank"><em>Accelerating the Dystopia</em></a>, <a href="https://entif.ai/articles/accelerating-the-dystopia/01-the-problem-is-the-substrate/" target="_blank">ETR-2026-07</a> publication lineage.

- **\[NTF-16\]** _Downstream Dangers of Distillation_, NTF-2026-16 research lineage.

## External standards, research, systems, and evaluations

- **\[X001\]** PAMSPEC (2026-07-19). Internet-Draft / primary spec. https\://datatracker.ietf.org/doc/draft-infantado-agent-memory-architecture/

- **\[X002\]** SAIHM Protocol \-01 (2026-05-27). Internet-Draft / candidate spec. https\://datatracker.ietf.org/doc/html/draft-saihm-memory-protocol-01

- **\[X003\]** W3C AI Agent Memory Interoperability CG (2026-07-16). W3C Community Group charter. https\://www\.w3.org/groups/cg/ai-agent-memory-interop/

- **\[X004\]** W3C PROV-O (2013-04-30). W3C Recommendation. https\://www\.w3.org/TR/prov-o/

- **\[X005\]** W3C ODRL 2.2 (2018-02-15). W3C Recommendation. https\://www\.w3.org/TR/odrl-model/

- **\[X006\]** W3C SHACL (2017-07-20). W3C Recommendation. https\://www\.w3.org/TR/shacl/

- **\[X007\]** XACML 3.0 (2013). OASIS Standard. https\://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-os-en.html

- **\[X008\]** Model Context Protocol Resources (2025-06-18). Protocol specification. https\://modelcontextprotocol.io/specification/2025-06-18/server/resources

- **\[X009\]** Memory Provenance Laundering / PPMF (2026-07-31). arXiv preprint. https\://arxiv.org/abs/2607.29167

- **\[X010\]** Auditing Provenance Sensitivity (2026-07-23). arXiv preprint. https\://arxiv.org/abs/2607.20827

- **\[X011\]** ContextNest (2026-07-02). arXiv preprint / open spec. https\://arxiv.org/abs/2607.02116

- **\[X012\]** Governed Shared Memory for Multi-Agent LLM Systems / MemClaw (2026-06-23). arXiv preprint \+ production system. https\://arxiv.org/abs/2606.24535

- **\[X013\]** Caura / MemClaw (2026). Product / open system. https\://caura.ai/

- **\[X014\]** SuperLocalMemory 4.0 (2026-08-08). arXiv preprint \+ open-source runtime. https\://arxiv.org/abs/2608.08253

- **\[X015\]** SurrealDB Agent Memory (2026). Product documentation. https\://surrealdb.com/docs/agent-memory

- **\[X016\]** GCTRL (2026). Product documentation. https\://gctrl.tech/docs

- **\[X017\]** ContextDB (atomsai) (2026). Open-source system. https\://github.com/atomsai/contextdb

- **\[X018\]** ContextDB (context-graph-ai) (2026). Open-source system. https\://github.com/context-graph-ai/contextdb

- **\[X019\]** EverMemOS (2026-01-05). ACL 2026 paper / open-source. https\://aclanthology.org/2026.acl-long.2125/

- **\[X020\]** MemoryOS (2025-05-30). arXiv preprint. https\://arxiv.org/abs/2506.06326

- **\[X021\]** Microsoft Agent Framework context providers (2026-08-25). First-party framework docs. https\://learn.microsoft.com/en-us/agent-framework/integrations/by-component/context-providers/

- **\[X022\]** Microsoft Agent Framework agent pipeline (2026). First-party framework docs. https\://learn.microsoft.com/en-us/agent-framework/agents/agent-pipeline

- **\[X023\]** Google ADK MemoryService (2026). First-party framework docs. https\://adk.dev/sessions/memory/

- **\[X024\]** Letta memory blocks (2026). First-party docs. https\://docs.letta.com/tutorials/attaching-detaching-blocks/

- **\[X025\]** Hermes memory providers (2026). First-party docs. https\://hermes-agent.nousresearch.com/docs/user-guide/features/memory-providers

- **\[X026\]** AgentPoison (2024). NeurIPS 2024 peer-reviewed. https\://proceedings.neurips.cc/paper_files/paper/2024/hash/eb113910e9c3f6242541c1652e30dfd6-Abstract-Conference.html

- **\[X027\]** Hidden in Memory: Sleeper Memory Poisoning (2026-05-14). arXiv preprint. https\://arxiv.org/abs/2605.15338

- **\[X028\]** When Agents Remember Too Much (2026-07-06). arXiv preprint. https\://arxiv.org/abs/2607.06595

- **\[X029\]** MemPoison (2026-07-16). arXiv preprint. https\://arxiv.org/abs/2607.14651

- **\[X030\]** Governance Decay (2026-06-27). arXiv preprint. https\://arxiv.org/abs/2606.22528

- **\[X031\]** Subliminal Learning (2026-04-15). Nature peer-reviewed. https\://www\.nature.com/articles/s41586-026-10319-8

- **\[X032\]** Hugging Face July 2026 incident disclosure (2026-07-16). First-party incident report. https\://huggingface.co/blog/security-incident-july-2026

- **\[X033\]** Hugging Face technical incident timeline (2026-07-27). First-party technical incident report. https\://huggingface.co/blog/agent-intrusion-technical-timeline

- **\[X034\]** OpenAI Hugging Face incident and road ahead (2026-08-26). First-party incident analysis. https\://openai.com/index/hugging-face-incident-and-the-road-ahead/

- **\[X035\]** Towards an integrative neuroscience of metacognition (2026-09-16). Nature Reviews Neuroscience review. https\://www\.nature.com/articles/s41583-026-01081-x

- **\[X036\]** An Alien Mind (2026-09-06). OpenAI research essay. https\://openai.com/index/an-alien-mind/

- **\[X037\]** Graphiti / Zep temporal knowledge graph (2026). First-party documentation. https\://help.getzep.com/graphiti/getting-started/overview

- **\[X038\]** Hindsight (2025-12-14). Paper \+ first-party documentation. https\://github.com/vectorize-io/hindsight

- **\[X039\]** MuninnDB ACTIVATE (2026). First-party documentation. https\://muninndb.com/docs/activate/

- **\[X040\]** QMD (2026). Open-source system. https\://github.com/tobi/qmd

- **\[X041\]** Karpathy LLM Wiki (2026-04-04). Design note / reference implementation concept. https\://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f

- **\[X042\]** CIMemories (2026). ICLR 2026 paper. https\://proceedings.iclr.cc/paper_files/paper/2026/hash/9a2bcfaf383638e166162a25b6dff125-Abstract-Conference.html

- **\[X043\]** MemEval (2026). Open evaluation framework. https\://github.com/ProsusAI/MemEval

- **\[X044\]** LongMemEval-V2 (2026-05). arXiv preprint \+ benchmark. https\://xiaowu0162.github.io/longmemeval-v2/

- **\[X045\]** Memory in the Age of AI Agents (2025-12). Survey preprint. https\://arxiv.org/abs/2512.13564

- **\[X046\]** Rethinking Memory in AI (2025-05). Survey preprint. https\://arxiv.org/abs/2505.00675

- **\[X047\]** LangMem (2026). First-party/open-source documentation. https\://langchain-ai.github.io/langmem/concepts/conceptual_guide/

- **\[X048\]** OpenViking (2026). Open-source first-party documentation. https\://github.com/volcengine/OpenViking/blob/main/docs/en/getting-started/01-introduction.md

- **\[X049\]** Mem0 Dream (2026-08-04). First-party product documentation. https\://mem0.ai/blog/dream-background-memory-consolidation-for-ai-agents

- **\[X050\]** Mem0 State of Agent Memory 2026 (2026-04-01). First-party technical/benchmark report. https\://mem0.ai/blog/state-of-ai-agent-memory-2026

- **\[S2-051\]** PAMSPEC draft-infantado-agent-memory-architecture-00 (2026-07-19. Verified 2026-09-18). Active individual Internet-Draft. https\://datatracker.ietf.org/doc/draft-infantado-agent-memory-architecture/

- **\[S2-052\]** SAIHM Protocol \-01 datatracker/history (2026-05-27. Stream changed 2026-07-25. Verified 2026-09-18). Individual Internet-Draft / former ISE submission. https\://datatracker.ietf.org/doc/draft-saihm-memory-protocol/

- **\[S2-053\]** W3C AI Agent Memory Interoperability Community Group (2026-06 to 2026-09. Verified 2026-09-18). W3C Community Group. https\://www\.w3.org/community/ai-agent-memory-interop/

- **\[S2-054\]** Model Context Protocol 2026-07-28 specification and changelog (2026-07-28). Protocol specification / primary documentation. https\://modelcontextprotocol.io/specification/2026-07-28

- **\[S2-055\]** Memory Provenance Laundering in LLM Agents / PPMF (2026-07-31). arXiv preprint. https\://arxiv.org/abs/2607.29167

- **\[S2-056\]** Auditing Provenance Sensitivity in LLM Agent Action Selection (2026-07-23). arXiv preprint. https\://arxiv.org/abs/2607.20827

- **\[S2-057\]** Hidden in Memory: Sleeper Memory Poisoning in LLM Agents (2026-05-14/18). arXiv preprint \+ code. https\://arxiv.org/abs/2605.15338

- **\[S2-058\]** MemPoison: Uncovering Persistent Memory Threats and Structural Blind Spots in LLM Agents (2026-07-16). arXiv preprint. https\://arxiv.org/abs/2607.14651

- **\[S2-059\]** Governance Decay: How Context Compaction Silently Erases Safety Constraints in Long-Horizon LLM Agents (2026-06-27). arXiv preprint. https\://arxiv.org/abs/2606.22528

- **\[S2-060\]** SurrealDB Agent Memory principles and provenance documentation (2026. Verified 2026-09-18). First-party product documentation. https\://surrealdb.com/docs/agent-memory/architecture/principles-and-goals

- **\[S2-061\]** SuperLocalMemory 4.0 (2026-08-08). arXiv preprint \+ open-source runtime. https\://arxiv.org/abs/2608.08253

- **\[S2-062\]** Governed Shared Memory for Multi-Agent LLM Systems / MemClaw (2026-06-23). arXiv preprint \+ production system. https\://arxiv.org/abs/2606.24535

- **\[S2-063\]** OpenViking current documentation and research index (2026. Verified 2026-09-18). First-party open-source documentation. https\://github.com/volcengine/OpenViking

- **\[S2-064\]** Microsoft Agent Framework agent pipeline (2026. Verified 2026-09-18). First-party framework documentation. https\://learn.microsoft.com/en-us/agent-framework/agents/agent-pipeline

- **\[S2-065\]** Hindsight recall vs reflect and retain write-path documentation (2026-07). First-party documentation. https\://hindsight.vectorize.io/blog/2026/07/24/recall-vs-reflect

- **\[S2-066\]** MuninnDB ACTIVATE quick start (2026. Verified 2026-09-18). First-party documentation. https\://muninndb.com/docs/quickstart

- **\[S2-067\]** LangMem prompt optimizer documentation (2026. Verified 2026-09-18). First-party/open-source documentation. https\://langchain-ai.github.io/langmem/guides/optimize_memory_prompt/

- **\[S2-068\]** Model Context Protocol 2026-07-28 release (2026-07-28). Primary protocol release note. https\://blog.modelcontextprotocol.io/posts/2026-07-28/

_Evidence cutoff: September 18, 2026\._

[image1]: /research-assets/forget-me-not/image1.png
[image2]: /research-assets/forget-me-not/image2.png
[image3]: /research-assets/forget-me-not/image3.png
[image4]: /research-assets/forget-me-not/image4.png
[image5]: /research-assets/forget-me-not/image5.png
[image6]: /research-assets/forget-me-not/image6.png
[image7]: /research-assets/forget-me-not/image7.png
[image8]: /research-assets/forget-me-not/image8.png
[image9]: /research-assets/forget-me-not/image9.png
[image10]: /research-assets/forget-me-not/image10.png
[image11]: /research-assets/forget-me-not/image11.png
[image12]: /research-assets/forget-me-not/image12.png
[image13]: /research-assets/forget-me-not/image13.png
[image14]: /research-assets/forget-me-not/image14.png
[image15]: /research-assets/forget-me-not/image15.png
[image16]: /research-assets/forget-me-not/image16.png
[image17]: /research-assets/forget-me-not/image17.png
